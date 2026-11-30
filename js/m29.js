// ===== m29: fix pass after the m28 playtest (t318u-t323u) =====
//   ?m29=0             everything off
//   ?m29safe=0         (t320u) coming back out of a side floor (ladder up/down, hole, crypt) or arriving anywhere new
//                      used to drop you, with only 1.2 s of grace and the screen still fading in, next to the main-stage foes
//                      who were frozen around the entrance - several swing at once and a low-HP Kael "dies instantly".
//                      Now every room change gives 2.5 s of spawn protection, cancels the swings of foes within 5 m and
//                      steps foes within 3.5 m back to 4.5-7 m (in line of sight, same floor height). No damage numbers change.
//   ?m29swap=0         (t319u) the stage-clear upgrade pick and the floor WEAPON CACHE equipped a weapon with no choice.
//                      Now, when the new weapon would replace the one you hold in that slot, a SWAP / KEEP card asks
//                      (keys: left/right + Enter/Space, E = swap, Esc/Backspace = keep; pad: d-pad + A, B = keep; mouse).
//                      KEEP on the pick screen goes back to the cards (pick something else); KEEP on a cache leaves it on the floor.
//   ?m29censerlook=0   (t318u) the censer drew its head twice in the idle coil (m20p draws it from WFX.coil AND again from
//                      its drawCoil fallback) = "2 bells". Now one censer head, plus a soft holy ember glow + rising smoke.
//                      Handle and Censer Comet untouched.
//   ?m29perf=0         (t323u/t325u) frame spikes near bosses / mini-bosses and in finishers (section 4 + engine.js M29P).
//   ?m29thin=0         (t327s1686, approved) at most 3 guards within 7 m of a ladder/hole exit, none within 4.5 m; extras moved next to far foes.
//   ?m29card=0         swap cards wait for a finisher to end; no pause menu behind them.
//   ?m29cryptlight=0   (t324u) catacombs / ossuary / lower side floors a little brighter (section 5).
(function () {
  const q = location.search, off = /[?&]m29=0(&|$)/.test(q);
  const k = n => !off && !new RegExp('[?&]m29' + n + '=0(&|$)').test(q);
  const M = window.M29 = { on: !off, k: { safe: k('safe'), swap: k('swap'), censerlook: k('censerlook'), perf: k('perf'), card: k('card'), thin: k('thin') }, n: {}, err: [] };
  const fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + (e && e.message || e)); };
  const inc = w => { M.n[w] = (M.n[w] || 0) + 1; };
  M.st = () => ({ on: M.on, k: M.k, n: M.n, err: M.err.slice(), build: typeof BUILD !== 'undefined' ? BUILD : '' });
  if (off) return;
  const poll = (fn, n, ms) => { let t = 0; const iv = setInterval(() => { try { if (fn() || ++t > n) clearInterval(iv); } catch (e) { fail('poll', e); clearInterval(iv); } }, ms || 100); };
  const copy = (a, b) => { try { for (const x of Object.keys(a)) b[x] = a[x]; } catch (e) { } return b; };

  // ---------- 1) safe arrival after every room change ----------
  const SAFE_T = 2.5;
  function clearLine(x0, y0, x1, y1) { const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 0.25); for (let i = 1; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; const c = (y | 0) * MW + (x | 0); if (x < 0 || y < 0 || x >= MW || y >= MH || SOLID[c]) return false; } return true; }
  function safeArrive(why) {
    try {
      if (typeof P === 'undefined' || !P || G.state !== 'play') return;
      P.iframes = Math.max(P.iframes || 0, SAFE_T); M.safeUntil = performance.now() + SAFE_T * 1000; M.lastWhy = why; inc('arrive_' + why);
      const pz = P.z || 0;
      for (const e of G.enemies || []) {
        if (!e || !e.alive || (e.d && e.d.boss)) continue;
        const dx = e.x - P.x, dy = e.y - P.y, d = Math.hypot(dx, dy);
        if (d > 5) continue;
        if (e.state === 'windup' || e.state === 'strike' || e.atk) { e.atk = null; if (e.state === 'windup' || e.state === 'strike') { e.state = 'chase'; e.st = 0; } inc('calmed'); }
        if (d < 3.5) {
          const a0 = Math.atan2(dy, dx) || 0; let best = null;
          for (const da of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.7, -1.7]) for (const r of [5.5, 4.5, 6.5, 7]) {
            const nx = P.x + Math.cos(a0 + da) * r, ny = P.y + Math.sin(a0 + da) * r, c = (ny | 0) * MW + (nx | 0);
            if (nx < 1 || ny < 1 || nx >= MW - 1 || ny >= MH - 1 || SOLID[c]) continue;
            const fz = floorAt(nx, ny); if (Math.abs(fz - (e.z != null ? e.z : pz)) > 0.6 || fz < -0.4) continue;
            if (!clearLine(e.x, e.y, nx, ny)) continue;
            best = [nx, ny, fz]; break;
          }
          if (best) { e.x = best[0]; e.y = best[1]; if (e.z != null) e.z = best[2]; e.vx = 0; e.vy = 0; inc('stepped'); }
        }
      }
      // still somebody on top of you (no room to step them back)? then you are the one moved: nearest free spot with nobody within 2.5 m
      const crowd = (x, y, r) => (G.enemies || []).some(e => e && e.alive && !e.hidden && !(e.d && e.d.boss) && Math.hypot(e.x - x, e.y - y) < r);
      if (crowd(P.x, P.y, 2.5)) {
        let best = null;
        for (const r of [1, 1.5, 2, 2.5, 3, 3.5, 4, 5]) { for (let i = 0; i < 16 && !best; i++) { const a = i / 16 * Math.PI * 2, nx = P.x + Math.cos(a) * r, ny = P.y + Math.sin(a) * r, c = (ny | 0) * MW + (nx | 0);
          if (nx < 1 || ny < 1 || nx >= MW - 1 || ny >= MH - 1 || SOLID[c]) continue; const fz = floorAt(nx, ny); if (Math.abs(fz - pz) > 0.35 || fz < -0.4) continue;
          if (!clearLine(P.x, P.y, nx, ny) || crowd(nx, ny, 3)) continue;
          let ok = true; for (const [ox, oy] of [[0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]]) if (SOLID[((ny + oy) | 0) * MW + ((nx + ox) | 0)]) ok = false; if (ok) best = [nx, ny, fz]; } if (best) break; }
        if (best) { P.x = best[0]; P.y = best[1]; P.z = best[2]; P.vx = P.vy = 0; inc('moved_you'); }
      }
      if (G.projectiles && G.projectiles.length) G.projectiles = G.projectiles.filter(p => !p || p.friendly || p.fromPlayer || Math.hypot(p.x - P.x, p.y - P.y) > 6);
    } catch (e) { fail('safe', e); }
  }
  M.safeArrive = safeArrive;
  if (M.k.safe) {
    poll(() => {
      if (!window.M20 || !M20.FL || typeof M20.FL.leave !== 'function' || typeof M20.FL.enter !== 'function') return false;
      const FL = M20.FL;
      const _lv = FL.leave; FL.leave = function (how) { const r = _lv.apply(this, arguments); if (r) safeArrive('leave_' + (how || '')); return r; }; copy(_lv, FL.leave);
      const _en = FL.enter; FL.enter = function () { const r = _en.apply(this, arguments); if (r) safeArrive('enter'); return r; }; copy(_en, FL.enter);
      return true;
    }, 900, 120);
    poll(() => {
      if (typeof nextStage !== 'function') return false;
      const _ns = nextStage; nextStage = function () { const r = _ns.apply(this, arguments); try { setTimeout(() => safeArrive('stage'), 0); } catch (e) { } return r; }; copy(_ns, nextStage);
      return true;
    }, 300, 100);
    // during the arrival window foes keep their distance: nobody closes inside 3.2 m or starts a swing there (they hesitate at the ring)
    poll(() => {
      if (typeof updateEnemy !== 'function') return false;
      const _ue = updateEnemy;
      updateEnemy = function (e) {
        const r = _ue.apply(this, arguments);
        try {
          if (M.safeUntil && performance.now() < M.safeUntil && e && e.alive && !(e.d && e.d.boss) && G.state === 'play') {
            const dx = e.x - P.x, dy = e.y - P.y, d = Math.hypot(dx, dy), R = 3.2;
            if (d < R && d > 0.01) {
              const nx = P.x + dx / d * R, ny = P.y + dy / d * R, c = (ny | 0) * MW + (nx | 0);
              if (!SOLID[c] && (e.d && e.d.fly || Math.abs(floorAt(nx, ny) - (e.z != null ? e.z : 0)) < 0.6)) { e.x = nx; e.y = ny; }
              if (e.state === 'windup' || e.state === 'strike') { e.state = 'chase'; e.st = 0; e.atk = null; }
              inc('held');
            }
          }
        } catch (er) { fail('hold', er); }
        return r;
      }; copy(_ue, updateEnemy);
      return true;
    }, 300, 100);
    // a hit can never take you from above 25% to dead during the arrival window (belt and braces next to the i-frames)
    poll(() => {
      if (typeof hurtPlayer !== 'function') return false;
      const _h = hurtPlayer; hurtPlayer = function () { if (M.safeUntil && performance.now() < M.safeUntil && G.state === 'play') { inc('blocked'); return 'dodged'; } return _h.apply(this, arguments); }; copy(_h, hurtPlayer);
      return true;
    }, 300, 100);
  }

  // ---------- 2) SWAP / KEEP on the upgrade pick + weapon cache ----------
  const SWM = ['m20spade', 'm20maul', 'm20forge', 'm20trident', 'm20halberd', 'voidhal'], WHM = ['m20censer', 'm20net'];
  const ident = () => { const w = P.wpn || {}, m = P.mods || {}; return { sword: [w.sword || 'base'].concat(SWM.filter(x => m[x])).join('+'), whip: [w.whip || 'base'].concat(WHM.filter(x => m[x])).join('+'), ranged: [w.ranged || 'pistol', w.xbt | 0].join('+') }; };
  function heldName(slot) {
    try {
      const w = P.wpn || {}, m = P.mods || {};
      const FI = (window.M20 && M20.FITEMS) || {};
      const uq = { m20spade: 'spade', m20maul: 'maul', m20forge: 'forgehammer', m20trident: 'trident', m20halberd: 'halberd', m20censer: 'censer', m20net: 'nettrident' };
      for (const mk of (slot === 'sword' ? SWM : slot === 'whip' ? WHM : [])) if (m[mk]) { if (mk === 'voidhal') return 'THE VOID HALBERD'; const I = FI[uq[mk]]; if (I) return I.name; }
      if (slot === 'ranged') { if (w.ranged === 'crossbow') return ['GOTHIC CROSSBOW', 'GOTHIC CROSSBOW', 'HELLFORGE ARBALEST', 'THE DAWNBRINGER'][w.xbt | 0] || 'GOTHIC CROSSBOW'; return 'SIDEARM PISTOL'; }
      const v = slot === 'sword' ? (w.sword || 'base') : (w.whip || 'base');
      if (v === 'base') return slot === 'sword' ? 'LONGSWORD' : 'LEATHER WHIP';
      const u = (typeof UPG !== 'undefined' ? UPG : []).find(u => u && u.kind === 'WEAPON' && u.ok && String(u.ok).indexOf("P.wpn." + slot + " !== '" + v + "'") >= 0);
      return u ? u.name : String(v).toUpperCase();
    } catch (e) { return 'YOUR WEAPON'; }
  }
  // dry-run take() to learn which slot it would replace, then put everything back
  function probe(u) {
    const snap = { wpn: Object.assign({}, P.wpn), mods: Object.assign({}, P.mods), hp: P.hp, mana: P.mana, hasPistol: P.hasPistol, picks: RUN.picks ? RUN.picks.slice() : null, big: G.bigText, nt: (G.toasts || []).length };
    const i0 = ident(); let i1 = null; const _sp = SFX && SFX.play, _ev = SFX && SFX.ev;
    try { if (SFX) { SFX.play = () => { }; SFX.ev = () => { }; } M._probe = 1; u.take(); i1 = ident(); }
    catch (e) { fail('probe', e); }
    finally {
      M._probe = 0; if (SFX) { SFX.play = _sp; SFX.ev = _ev; }
      for (const x of Object.keys(P.wpn)) if (!(x in snap.wpn)) delete P.wpn[x]; Object.assign(P.wpn, snap.wpn);
      for (const x of Object.keys(P.mods)) if (!(x in snap.mods)) delete P.mods[x]; Object.assign(P.mods, snap.mods);
      P.hp = snap.hp; P.mana = snap.mana; P.hasPistol = snap.hasPistol; if (snap.picks) RUN.picks = snap.picks; G.bigText = snap.big; if (G.toasts && G.toasts.length > snap.nt) G.toasts.length = snap.nt;
    }
    if (!i1) return null;
    for (const s of ['sword', 'whip', 'ranged']) if (i0[s] !== i1[s]) return { slot: s, from: heldName(s) };
    return null;
  }
  M.probe = probe;
  if (M.k.swap) poll(() => {
    if (typeof choose !== 'function' || typeof pickInput !== 'function' || typeof render !== 'function' || typeof sctx === 'undefined' || typeof text !== 'function') return false;
    const _choose = choose, _pi = pickInput;
    const ask = (u, slot, from, go, keep, where) => { M.q = { u, slot, from, go, keep, where, sel: 0, t: 0 }; inc('ask_' + where); try { if (typeof releaseAll === 'function') releaseAll(); } catch (e) { } };
    const decide = (swap) => { const qq = M.q; if (!qq) return; M.q = null; try { if (swap) { inc('swap_' + qq.where); qq.go(); } else { inc('keep_' + qq.where); qq.keep(); } } catch (e) { fail('decide', e); } try { if (typeof releaseAll === 'function') releaseAll(); } catch (e) { } };
    M.decide = decide;
    choose = function (i) {
      try {
        if (!M.q && !M._go && G.state === 'pick' && !RUN.picked && RUN.choices && RUN.choices[i] && RUN.choices[i].kind === 'WEAPON') {
          const u = RUN.choices[i], pr = probe(u);
          if (pr) { ask(u, pr.slot, pr.from, () => { M._go = 1; try { _choose(i); } finally { M._go = 0; } }, () => { RUN.pickT = 0.45; }, 'pick'); return; }
        }
      } catch (e) { fail('choose', e); }
      return _choose.apply(this, arguments);
    }; copy(_choose, choose);
    const input = () => {
      const qq = M.q; qq.t += 1 / 60; if (qq.t < 0.25) return;
      if (KP.ArrowLeft || KP.KeyA || KP.ArrowRight || KP.KeyD || KP.ArrowUp || KP.ArrowDown) { qq.sel = 1 - qq.sel; try { SFX.play('swing', 0.25); } catch (e) { } }
      if (KP.KeyE) return decide(true);
      if (KP.Escape || KP.Backspace || KP.PadBack) return decide(false);
      if (KP.Enter || KP.Space || KP.PadOK) return decide(qq.sel === 0);
      if (typeof MBP !== 'undefined' && MBP[0] && M.hit != null) return decide(M.hit === 0);
    };
    pickInput = function () { if (M.q && M.q.where === 'pick') { try { input(); } catch (e) { fail('pin', e); decide(true); } return; } return _pi.apply(this, arguments); }; copy(_pi, pickInput);
    if (typeof pauseMenuInput === 'function') { const _pm = pauseMenuInput; pauseMenuInput = function () { if (M.q && M.q.where === 'cache') { try { input(); } catch (e) { fail('cin', e); decide(true); } return; } return _pm.apply(this, arguments); }; copy(_pm, pauseMenuInput); }
    // weapon cache on the floor
    if (typeof PICK !== 'undefined' && PICK.cache && typeof grantWeaponCache === 'function') {
      const D = PICK.cache, _f = D.f;
      D.f = function (p) {
        try {
          if (!M._go && G.state === 'play' && !M.q) {
            if (M.skipP === p) { if (Math.hypot(p.x - P.x, p.y - P.y) < 1.2) return false; M.skipP = null; }
            // roll the cache's weapon now (same rule as grantWeaponCache) so the card names it
            const ws = UPG.filter(u => u.kind === 'WEAPON' && u.ok() && isUnlocked(u.id)), xb = ws.find(u => u.id === 'crossbow');
            const u = xb && Math.random() < 0.6 ? xb : ws[(Math.random() * ws.length) | 0];
            if (u) { const pr = probe(u); if (pr) {
              G.paused = true; G.pmSel = 0; G.pmPage = null;
              ask(u, pr.slot, pr.from, () => { G.paused = false; u.take(); RUN.picks.push(u.id); G.bigText = { img: null, t1: u.name, t2: 'WEAPON CACHE', t: 0, dur: 3 }; toast(u.desc, '', RARITY[u.r].c, 5); SFX.play('pickup'); SFX.play('glint'); try { rumbleFx('parry'); synergyToast(u); } catch (e) { } p.taken = true; },
                () => { G.paused = false; M.skipP = p; G.bigText = { img: null, t1: 'KEPT YOUR ' + pr.slot.toUpperCase(), t2: 'The cache stays here.', t: 0, dur: 2 }; }, 'cache');
              return false; } }
          }
        } catch (e) { fail('cache', e); }
        return _f.apply(this, arguments);
      }; copy(_f, D.f);
    }
    addEventListener('mousemove', e => { try { if (!M.q || !M.box) return; const r = screen.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H; M.hit = null; M.box.forEach((b, i) => { if (x >= b[0] && x <= b[0] + b[2] && y >= b[1] && y <= b[1] + b[3]) { M.hit = i; M.q.sel = i; } }); } catch (er) { } });
    const wrapT = (str, n) => { const out = []; let line = ''; for (const w of String(str).split(' ')) { if ((line + ' ' + w).trim().length > n) { out.push(line.trim()); line = w; } else line += ' ' + w; } if (line.trim()) out.push(line.trim()); return out; };
    const card = (c) => {
      const qq = M.q; if (!qq) return; const u = qq.u, pad = G.inputMode === 'pad';
      c.save(); c.fillStyle = 'rgba(10,0,20,0.82)'; c.fillRect(0, 0, W, H);
      const w = 380, h = 176, x = (W - w) / 2 | 0, y = (H - h) / 2 - 6 | 0;
      c.fillStyle = '#140818'; c.fillRect(x, y, w, h); if (typeof goldFrame === 'function') goldFrame(c, x, y, w, h, '#f0c040');
      text(c, 'SWAP YOUR ' + qq.slot.toUpperCase() + '?', W / 2, y + 9, '#c8a0ff', 'center', 1);
      text(c, u.name, W / 2, y + 22, '#ffe080', 'center', 1.1);
      const L = wrapT(u.desc || '', 50).slice(0, 4); L.forEach((l, i) => text(c, l, W / 2, y + 40 + i * 10, '#e8dcff', 'center', 0.72));
      text(c, 'YOU HOLD: ' + qq.from, W / 2, y + 86 + Math.max(0, L.length - 3) * 10, '#ffb0a0', 'center', 0.72);
      const bw = 120, bh = 22, by = y + h - 50, b0 = [W / 2 - bw - 8 | 0, by, bw, bh], b1 = [W / 2 + 8 | 0, by, bw, bh]; M.box = [b0, b1];
      [[b0, 'SWAP', '#80ffb0'], [b1, 'KEEP', '#ffb0a0']].forEach(([b, lb, col], i) => {
        const sel = qq.sel === i; c.fillStyle = sel ? 'rgba(160,80,255,0.55)' : 'rgba(60,30,80,0.8)'; c.fillRect(b[0], b[1], b[2], b[3]);
        c.fillStyle = sel ? '#f0c040' : '#5a3a70'; c.fillRect(b[0], b[1], b[2], 1); c.fillRect(b[0], b[1] + b[3] - 1, b[2], 1); c.fillRect(b[0], b[1], 1, b[3]); c.fillRect(b[0] + b[2] - 1, b[1], 1, b[3]);
        text(c, lb, b[0] + b[2] / 2, b[1] + 7, sel ? '#ffffff' : col, 'center', 1.2);
      });
      text(c, qq.where === 'pick' ? 'KEEP goes back to the cards.' : 'KEEP leaves the cache here.', W / 2, y + h - 24, '#a090b0', 'center', 0.6);
      text(c, pad ? 'D-PAD choose   A confirm   B keep' : 'LEFT/RIGHT choose  ENTER confirm  E swap  ESC keep', W / 2, y + h - 13, '#b8a8c8', 'center', 0.62);
      c.restore(); inc('draw');
    };
    { const _r = render; render = function () { const o = _r.apply(this, arguments); try { if (M.q) card(sctx); } catch (e) { fail('card', e); } return o; }; copy(_r, render); }
    // the pick screen may draw outside render(): draw after drawPick too
    if (typeof drawPick === 'function') { const _dp = drawPick; drawPick = function () { const o = _dp.apply(this, arguments); try { if (M.q && M.q.where === 'pick') { M._dpDrawn = 1; } } catch (e) { } return o; }; copy(_dp, drawPick); }
    return true;
  }, 900);

  // ---------- 3) one censer head ----------
  if (M.k.censerlook) poll(() => {
    if (typeof drawCoil !== 'function' || !window.M20P || !M20P.ready || !M20P.art || !M20P.art.censer || !M20P.art.censer.tip || !M20P.art.censer.tip.img) return false;
    const A = M20P.art.censer, tip = A.tip.img, tg = A.tipglow && A.tipglow.img;
    const KEEP = /[?&]m29tip=1(&|$)/.test(q) ? 1 : 2;   // keep the 2nd head (drawCoil's hang point, right under the chain end)
    // one head per frame: when the lash is out (swing / recover), its moving head is the censer; the coil's is dropped
    M.fid = 0; M.lashF = -1; M.coilF = -1;
    { const _dvm = drawViewModel; drawViewModel = function () { M.fid++; return _dvm.apply(this, arguments); }; copy(_dvm, drawViewModel); }
    if (typeof drawVMHD === 'function') { const _hd = drawVMHD; drawVMHD = function () { M.fid++; return _hd.apply(this, arguments); }; copy(_hd, drawVMHD); }
    if (window.WFX && typeof WFX.lash === 'function') { const _l = WFX.lash; WFX.lash = function (ctx, pts) { let cur = null; try { cur = M20P.current && M20P.current(); } catch (e) { }
      if (cur && cur.k === 'censer' && ctx && pts && pts.length > 1) { const d = ctx.drawImage, coilDrawn = M.coilF === M.fid; let nt = 0;
        ctx.drawImage = function (im) { if (im === tip) nt++; return d.apply(this, arguments); };
        try { return _l.apply(this, arguments); } finally { delete ctx.drawImage; if (ctx.drawImage !== d) ctx.drawImage = d; if (nt) M.lashF = M.fid; } }
      return _l.apply(this, arguments); }; copy(_l, WFX.lash); }
    const _dc = drawCoil;
    drawCoil = function (ctx) {
      let cur = null; try { cur = M20P.current && M20P.current(); } catch (e) { }
      if (!cur || cur.k !== 'censer' || !ctx || typeof ctx.drawImage !== 'function') return _dc.apply(this, arguments);
      const d = ctx.drawImage; let nt = 0, ng = 0; const pos = [];
      ctx.drawImage = function (im) {
        const lashOut = M.lashF === M.fid || !!(P && P.whip);
        if (im === tip) { nt++; if (nt !== KEEP || lashOut) { inc('tipdrop'); return; } pos.push([arguments[1], arguments[2]]); M.coilF = M.fid; }
        else if (im === tg && tg) { ng++; if (ng !== KEEP || lashOut) return; }
        return d.apply(this, arguments);
      };
      try { return _dc.apply(this, arguments); }
      finally {
        delete ctx.drawImage; if (ctx.drawImage !== d) ctx.drawImage = d;
        try { if (pos.length) embers(ctx, pos[0][0] + (tip.width >> 1), pos[0][1] + Math.round(tip.height * 0.55)); } catch (e) { fail('emb', e); }
      }
    }; copy(_dc, drawCoil);
    // soft holy ember glow + two wisps of rising censer smoke (overlay only)
    function embers(ctx, cx, cy) {
      const t = (typeof G !== 'undefined' && G.t) || 0, a = 0.8 + 0.2 * Math.sin(t * 4.6);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 20); g.addColorStop(0, 'rgba(190,255,170,' + (0.30 * a).toFixed(3) + ')'); g.addColorStop(0.5, 'rgba(80,230,120,' + (0.12 * a).toFixed(3) + ')'); g.addColorStop(1, 'rgba(60,200,110,0)');
      ctx.fillStyle = g; ctx.fillRect(cx - 20, cy - 20, 40, 40);
      ctx.globalCompositeOperation = 'source-over';
      for (let j = 0; j < 6; j++) { const u = ((t * 0.45 + j / 6) % 1), yy = cy - 14 - u * 26, xx = cx + Math.sin(t * 1.7 + j * 1.9 + u * 4) * (2 + u * 5), al = (1 - u) * 0.28;
        ctx.fillStyle = 'rgba(210,230,215,' + al.toFixed(3) + ')'; const s = 2 + (u * 3 | 0); ctx.fillRect(Math.round(xx - s / 2), Math.round(yy), s, s); }
      ctx.restore(); inc('emb');
    }
    return true;
  }, 900);

  // ---------- 4) perf near big foes (t323u / t325u) ----------
  //   engine.js: magnified-sprite texel-row cache (?m29sprc=0) + light shafts only where the beam is (?m29shaft=0) - both pixel-identical.
  //   here: ?m29warm=0 - a big foe's first hit used to build its blood mask (46 blobs over ~200x200 texels = 4-5 ms) and its
  //   opaque core in that frame; now every foe/boss texture on the floor is prepared in idle time after each room change.
  M.k.warm = M.k.perf && k('warm');
  if (M.k.warm) {
    const Q = []; let busy = false;
    const want = n => { if (n && typeof Engine !== 'undefined' && Engine.tex[n] && !Engine.masks[n] && Q.indexOf(n) < 0) Q.push(n); };
    function scan() {
      try {
        for (const e of (G.enemies || [])) { if (!e || !e.alive || !e.d) continue; want(e.d.spr); if (e.d.boss || (e.maxhp || 0) > 400) for (const n of Object.keys(Engine.tex)) if (n.indexOf(e.d.spr) === 0 && n !== e.d.spr) want(n); }
        if (G.boss && G.boss.d) want(G.boss.d.spr);
      } catch (e) { fail('scan', e); }
      pump();
    }
    function pump() {
      if (busy || !Q.length) return; busy = true;
      const step = (dl) => {
        const t0 = performance.now();
        try { while (Q.length && performance.now() - t0 < 4) { const n = Q.shift(); if (!Engine.masks[n] && Engine.tex[n] && Engine.tex[n].d) { bloodMaskFor(n); try { sprCore(n); texSpans(n, Engine.tex[n]); } catch (e) { } inc('warm'); } } } catch (e) { fail('warm', e); Q.length = 0; }
        if (Q.length) next(); else busy = false;
      };
      const next = () => (window.requestIdleCallback ? requestIdleCallback(step, { timeout: 250 }) : setTimeout(step, 30));
      next();
    }
    M.warmScan = scan;
    poll(() => {
      if (typeof bloodMaskFor !== 'function' || typeof sprCore !== 'function' || !window.M20 || !M20.FL) return false;
      const FL = M20.FL;
      const hook = (o, n) => { const f = o[n]; if (typeof f !== 'function') return; o[n] = function () { const r = f.apply(this, arguments); try { setTimeout(scan, 400); } catch (e) { } return r; }; copy(f, o[n]); };
      hook(FL, 'enter'); hook(FL, 'leave');
      if (typeof nextStage === 'function') hook(window, 'nextStage');
      setTimeout(scan, 1500);
      return true;
    }, 300, 100);
  }

  // ---------- 5) brighter catacombs / underground (t324u) ----------  ?m29cryptlight=0
  //   the stage-2 Weeping Catacombs, stage-3 Blood Ossuary and every lower side floor (ladder down / hole) get a modest lift of
  //   their ambient light: each channel moves 55% of the way toward 0.72 (dark rooms gain most, torches and colour stay), and the
  //   distance gloom there is 40% lighter. World pass only - the hand / weapon layer is drawn later and untouched.
  M.k.cryptlight = k('cryptlight');
  if (M.k.cryptlight) poll(() => {
    if (typeof buildLightmap !== 'function' || !window.M20 || !M20.FL || typeof M20.FL.enter !== 'function') return false;
    const FL = M20.FL; let pend = null;
    const _en = FL.enter; FL.enter = function (id) { pend = id; try { return _en.apply(this, arguments); } finally { pend = null; } }; copy(_en, FL.enter);
    const under = () => {
      try {
        const id = pend || FL.cur; if (id) { const d = FL.defs && FL.defs[id]; return !!(d && d.which === 'down'); }
        if (typeof RUN === 'undefined' || !RUN.on || RUN.hub) return false;
        const th = typeof curTheme === 'function' ? curTheme() : null; return !!(th && /CATACOMB|OSSUARY/i.test(th.name || ''));
      } catch (e) { return false; }
    };
    M.under = under;
    M.relight = (on) => { M.liftOn = on; try { if (M.rawLM && M.rawLM[2] === (FL.cur || '')) buildLightmap(M.rawLM[0], M.rawLM[1]); } catch (e) { fail('relight', e); } M.liftOn = true; };
    const _bl = buildLightmap;
    buildLightmap = function (lights, amb) {
      try { M.rawLM = [lights, amb, pend || FL.cur || '']; if (amb && amb.length >= 3 && M.liftOn !== false && under()) { const T = 0.72, f = 0.55; amb = [0, 1, 2].map(i => amb[i] < T ? amb[i] + (T - amb[i]) * f : amb[i]); inc('lift'); M.lastAmb = amb; } } catch (e) { fail('lift', e); }
      return _bl.call(this, lights, amb);
    }; copy(_bl, buildLightmap);
    // distance gloom sinks far floors into black; underground it sinks 30% less (far foes stay readable)
    if (window.M11 && M11.L2 && typeof M11.L2.look === 'function') {
      const _r = render; render = function () {
        try { const lk = M11.L2.look(); if (lk) { if (lk._m29g === undefined) lk._m29g = lk.gloom; const g0 = lk._m29g !== undefined ? lk._m29g : 0.45; const want = (M.liftOn !== false && under()) ? g0 * 0.6 : lk._m29g; if (lk.gloom !== want) lk.gloom = want; } } catch (e) { fail('gloom', e); }
        return _r.apply(this, arguments);
      }; copy(_r, render);
    }
    return true;
  }, 300, 100);
  // ---------- 6) m29card (?m29card=0): swap cards wait for a finisher to end; no pause menu behind them ----------
  //   bug 7: a weapon pickup / cache touched mid-finisher opened its card and froze the finisher under it. Now the pickup simply
  //          isn't taken until G.finisher is over (you are still standing on it, so the card opens a moment later).
  //   bug 8: the card is shown on its own (G.pmHide hides the PAUSED menu + side panels behind it); m28's footer line is split in two.
  if (M.k.card) poll(() => {
    if (typeof PICK === 'undefined' || !window.M28 || (M28.k.swap && !M28.swapDecide) || (M.k.swap && !M.decide)) return false;
    const ks = Object.keys(PICK).filter(t => /^m20bp_/.test(t) || t === 'cache');
    for (const t of ks) { const D = PICK[t], _f = D.f; D.f = function (p) { if (G.finisher && G.state === 'play') { inc('defer'); return false; } return _f.apply(this, arguments); }; copy(_f, D.f); }
    const _r = render; render = function () { const up = !!((window.M28 && M28.swapQ) || (M.q && M.q.where === 'cache')); G.pmHide = up; try { return _r.apply(this, arguments); } finally { G.pmHide = false; } }; copy(_r, render);
    M.nCardKeys = ks.length; return true;
  }, 300, 100);
  // ---------- 7) m29thin (?m29thin=0): fewer guards at ladder / hole exits (design change approved by the player, t327s1686) ----------
  //   At level build, at most THIN_KEEP non-boss foes may stand within THIN_R m of a side-floor entrance, and none closer than THIN_MIN m.
  //   The extras are not deleted: they are moved next to other foes far from every entrance (same total, the fights just happen elsewhere).
  //   Same rule around the 'THE WAY FORWARD' let-out point when you leave a side floor forward (only foes that are not awake yet).
  const THIN_R = 7, THIN_KEEP = 3, THIN_MIN = 4.5, THIN_FAR = 11;
  function thinAround(pts, R, onlySleeping) {
    try {
      if (!pts.length || !G.enemies || typeof SOLID === 'undefined') return 0;
      const rng = (window.M20 && M20.rng && M20.fnv) ? M20.rng(M20.fnv((RUN.seed | 0) + ':m29thin:' + RUN.stage + ':' + pts.length)) : Math.random;
      const ok = e => e && e.alive && (!e.hidden || e.m20bur) && !(e.d && e.d.boss) && !(onlySleeping && e.awake);   // burrowers hide underground but still count
      const minD = (x, y) => Math.min(...pts.map(p => Math.hypot(x - p[0], y - p[1])));
      const bx = G.boss && !G.boss.hidden ? G.boss.x : null, by = G.boss ? G.boss.y : null;
      const st = LEVEL && LEVEL.start ? LEVEL.start : { x: P.x, y: P.y };
      const anchors = G.enemies.filter(e => ok(e) && minD(e.x, e.y) >= THIN_FAR && Math.hypot(e.x - st.x, e.y - st.y) > 10 && (bx == null || Math.hypot(e.x - bx, e.y - by) > 12));
      if (!anchors.length) { inc('thin_noanchor'); return 0; }
      let moved = 0;
      for (const p of pts) {
        const near = G.enemies.filter(e => ok(e) && Math.hypot(e.x - p[0], e.y - p[1]) < R).sort((a, b) => Math.hypot(b.x - p[0], b.y - p[1]) - Math.hypot(a.x - p[0], a.y - p[1]));
        const keep = near.filter(e => Math.hypot(e.x - p[0], e.y - p[1]) >= THIN_MIN).slice(0, THIN_KEEP);
        for (const e of near) {
          if (keep.includes(e)) continue;
          let spot = null;
          for (let t = 0; t < 48 && !spot; t++) {
            const a = anchors[(rng() * anchors.length) | 0], ang = rng() * Math.PI * 2, r = 1 + rng() * 1.8;
            const nx = a.x + Math.cos(ang) * r, ny = a.y + Math.sin(ang) * r, c = (ny | 0) * MW + (nx | 0);
            if (nx < 1 || ny < 1 || nx >= MW - 1 || ny >= MH - 1 || SOLID[c]) continue;
            const fz = floorAt(nx, ny), az = a.z != null ? a.z : floorAt(a.x, a.y); if (Math.abs(fz - az) > 0.5 || fz < -0.4) continue;
            let wallOk = true; const er = Math.max(0.45, (e.r || 0.4) + 0.08); for (let k = 0; k < 8; k++) { const ox = Math.cos(k * Math.PI / 4) * er, oy = Math.sin(k * Math.PI / 4) * er; if (SOLID[((ny + oy) | 0) * MW + ((nx + ox) | 0)]) wallOk = false; }
            if (wallOk && typeof blocked === 'function' && !(e.d && e.d.fly) && blocked(nx, ny, fz, e.r || 0.3, 0.33, false)) wallOk = false;
            if (!wallOk || !clearLine(a.x, a.y, nx, ny) || minD(nx, ny) < THIN_FAR - 1) continue;
            spot = [nx, ny, fz];
          }
          if (spot) { e.x = spot[0]; e.y = spot[1]; if (e.z != null) e.z = spot[2]; e.vx = 0; e.vy = 0; if (e.home) { e.home.x = spot[0]; e.home.y = spot[1]; } if (e.hx != null) { e.hx = spot[0]; e.hy = spot[1]; } moved++; inc('thin_moved'); }
          else inc('thin_nospot');
        }
      }
      return moved;
    } catch (e) { fail('thin', e); return 0; }
  }
  M.thinAround = thinAround;
  if (M.k.thin) poll(() => {
    if (!window.M20 || !M20.FL || typeof M20.FL.placeEntrances !== 'function' || typeof M20.FL.leave !== 'function') return false;
    const FL = M20.FL;
    const _pe = FL.placeEntrances; FL.placeEntrances = function () {
      const r = _pe.apply(this, arguments);
      try { if (M._thinPend && FL.ents && FL.ents.length && !FL.cur) { M._thinPend = 0; M.lastThin = thinAround(FL.ents.map(e => [e.x, e.y]), THIN_R, false); } } catch (e) { fail('thinpe', e); }
      return r;
    }; copy(_pe, FL.placeEntrances);
    if (typeof newGame === 'function') { const _ng = newGame; newGame = function () { M._thinPend = 1; let r; try { r = _ng.apply(this, arguments); } finally { M._thinPend = 0; } try { if (!FL.cur && FL.ents && FL.ents.length && RUN.on && !RUN.hub) M.lastThin2 = thinAround(FL.ents.map(e => [e.x, e.y]), THIN_R, false); } catch (e) { fail('thin2', e); } return r; }; copy(_ng, newGame); }
    const _lv = FL.leave; FL.leave = function (how) {
      const r = _lv.apply(this, arguments);
      try { if (r && how === 'fwd') thinAround([[P.x, P.y]], THIN_R, true); } catch (e) { fail('thinlv', e); }
      return r;
    }; copy(_lv, FL.leave);
    // the current level may already be built when this installs (boot): thin it once now
    try { if (G.state === 'play' && RUN.on && !RUN.hub && !FL.cur && FL.ents.length && !(G.t > 3)) { M.lastThin = thinAround(FL.ents.map(e => [e.x, e.y]), THIN_R, false); } } catch (e) { }
    return true;
  }, 300, 100);
})();
