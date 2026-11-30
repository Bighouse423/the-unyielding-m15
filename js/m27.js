// ===== m27: the four 7/10 blockers (t302u "fix all the issues") =====
//   ?m27diff=0    stages 6-7 (Arena, Necropolis) smoothing: non-boss enemy HP x DIFF[st].hp and their hit damage x DIFF[st].dmg (bosses, every other stage untouched)
//   ?m27wash=0    steady damage = red EDGE vignette (only the first hit after a calm spell pulses the whole screen, briefly);
//                 low-HP vignette keeps the centre clear. Screen Flashes setting still scales/turns it off. (game.js draw)
//   ?m27qual=0    Auto quality: weak machine at boot (<=2 cores, <=2 GB, 4 cores with <=4 GB, or a slow boot benchmark) or sustained frame time over
//                 budget -> LOW preset (half-res rays + no bloom + fewer particles; same art). Settings > Quality High still wins.
//   ?m27tips=0    tips never pop during combat (foe awake within 8 tiles, or hit in the last 2.5 s); they wait for 2 s of calm,
//                 and at most one tip per 15 s. Stage-1 floor hints (signs) wait the same way.
//   ?m27photo=0   photosensitivity notice: any key or controller button dismisses it (click/tap already did) (it still shows, once).
//   ?m27censer=0  the Censer Flail turned back into the Fire Whip (burning rope, fire handle, fire-whip HUD icon) whenever the
//                 right hand held one of the forged uniques (halberd, trident, maul, forge hammer, spade, void halberd):
//                 m20p picks ONE unique per frame and the sword won. Now the whip slot is the censer with every sword:
//                 handle, chain, green censer head, coil, lash, charge and the HUD icon.
//   ?m27holy=0    (t307u) holy Censer Flail: golden-white / green holy glow OVERLAY along the chain + handle (art and hand poses untouched),
//                 and its charged special becomes HOLY FLAMES = the Fire Serpent mechanic recoloured holy (22 per foe, range 8, pierces;
//                 the censer's own 4.5 s cooldown kept) instead of the single-target Censer Comet (28).
//   ?m27scourge=0 (t308u) the Retiarius Net-Trident becomes SERAPH'S SCOURGE: same slot, unlock, price and save id (m20nettrident /
//                 mods.m20net, so old saves holding the trident get the Scourge). Looks: the holy chain censer, head 1.5x, stronger gold-white
//                 holy glow (overlay; hand poses untouched). Lash keeps the snare (shown as BOUND). Charge SERAPH FLAMES = the holy-flame
//                 wave upgraded: 28 per foe (censer 22), 1.4 wide (0.7), range 11 (8), ending in a 2.2-radius holy burst (18).
//   ?m27=0        everything off
(function () {
  const q = location.search, off = /[?&]m27=0(&|$)/.test(q);
  const k = n => !off && !new RegExp('[?&]m27' + n + '=0(&|$)').test(q);
  const M = window.M27 = { on: !off, k: { diff: k('diff'), wash: k('wash'), qual: k('qual'), tips: k('tips'), photo: k('photo'), censer: k('censer'), holy: k('holy'), scourge: k('scourge') },
    n: { cdvm: 0, ctip: 0, cicon: 0, diff: 0, held: 0, released: 0, signs: 0, photo: 0, qlow: 0, qwhy: '' }, err: [], lastBusy: -99, lastTip: -99 };
  const fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + (e && e.message || e)); };
  M.st = () => ({ on: M.on, k: M.k, n: M.n, err: M.err.slice(), build: typeof BUILD !== 'undefined' ? BUILD : '' });
  if (off) return;

  // ---------- 1) stages 6-7 smoothing ----------
  const DIFF = M.DIFF = { 6: { hp: 0.70, dmg: 0.70 }, 7: { hp: 0.65, dmg: 0.60 } };
  M.diffApply = function () {
    try {
      if (!M.k.diff || typeof RUN === 'undefined' || !RUN.on || RUN.hub) return;
      const d = DIFF[RUN.stage]; if (!d || (RUN.cfg && RUN.cfg.abyss)) return;
      for (const e of G.enemies) {
        if (!e || e._m27 || (e.d && e.d.boss)) continue;
        e._m27 = 1; const f = e.hp / (e.maxhp || 1); e.maxhp = Math.max(1, Math.round(e.maxhp * d.hp)); e.hp = Math.max(1, Math.round(e.maxhp * Math.min(1, f > 0 ? f : 1))); if (d.dmg) e.dmgMul = (e.dmgMul || 1) * d.dmg; M.n.diff++;
      }
    } catch (e) { fail('diff', e); }
  };
  function hookDiff() {
    if (typeof buildStage !== 'function' || buildStage._m27) return !!(typeof buildStage === 'function');
    const _b = buildStage;
    buildStage = function () { const r = _b.apply(this, arguments); M.diffApply(); return r; };
    for (const x of Object.keys(_b)) buildStage[x] = _b[x];
    buildStage._m27 = 1; return true;
  }
  // later spawns on those stages (ambush / waves) get the same scale
  function hookMake() {
    if (typeof makeEnemy !== 'function' || makeEnemy._m27) return;
    const _m = makeEnemy;
    makeEnemy = function () { const e = _m.apply(this, arguments); try { if (M.k.diff && e && typeof RUN !== 'undefined' && RUN.on && !RUN.hub && DIFF[RUN.stage] && !(RUN.cfg && RUN.cfg.abyss) && !(e.d && e.d.boss) && G.state === 'play') setTimeout(M.diffApply, 0); } catch (x) { } return e; };
    for (const x of Object.keys(_m)) makeEnemy[x] = _m[x];
    makeEnemy._m27 = 1;
  }

  // ---------- 4) tips: never during combat ----------
  M.busy = function () {
    try {
      if (typeof G === 'undefined' || G.state !== 'play') return false;
      const tn = G.t || 0;
      let b = (P.hurtT || 0) > 0;   // taking damage = not calm (matches m20fix's hurt hold, so the two never ping-pong a tip)
      if (!b) for (const e of G.enemies) { if (!e || !e.alive || e.hidden) continue; const d = Math.hypot(e.x - P.x, e.y - P.y); if ((e.awake && d < 8) || d < 4) { b = true; break; } }
      if (b) M.lastBusy = tn;
      return b || tn - M.lastBusy < 2.0;
    } catch (e) { return false; }
  };
  function hookTips() {
    if (!M.k.tips || !window.TIPS || !window.M8DRAW || M8DRAW._m27) return;
    const T = TIPS; M.held = [];
    M8DRAW.unshift(function () {
      try {
        if (G.state !== 'play' || G.paused || (window.OPT && OPT.open)) return;
        const busy = M.busy(), tn = G.t || 0;
        if (T.q.length) { for (const id of T.q) if (!M.held.includes(id)) M.held.push(id); T.q.length = 0; }
        if (T.cur && busy && !T.cur.out && T.t < 0.25 && !T.cur._m27) { const id = T.cur.id; T.cur = null; try { T.seen[id] = 0; } catch (e) { } M.held.unshift(id); }
        else if (T.cur && busy && !T.cur.out && T.t >= 0.25) T.cur.out = 0.001;   // combat started under a tip: fade it (read the rest later in Codex)
        const card = !!((G.toasts && G.toasts.length) || (G.bigText && G.bigText.t < (G.bigText.dur || 3))); if (!card) M.cardFree = tn;
        if (!T.cur && M.held.length && !busy && tn - M.lastTip > 15 && (!card || tn - (M.cardFree || 0) > 20)) { const id = M.held.shift(); T.q.push(id); M.lastTip = tn; M.n.released++; }
      } catch (e) { fail('tips', e); }
    });
    // the queue we just released must not be swallowed again this frame
    const _f = T.fire.bind(T);
    T.fire = function (id) {
      if (!M.k.tips) return _f(id);
      try { if (!(window.OPT && OPT.S && OPT.S.tips) || T.seen[id] || M.held.includes(id) || T.q.includes(id) || (T.cur && T.cur.id === id)) return; } catch (e) { return _f(id); }
      M.held.push(id); M.n.held++;
    };
    M8DRAW._m27 = 1;
    // a second guard at the END of the draw list: other tip layers (m21o promote) can set TIPS.cur directly
    setTimeout(() => { try { M8DRAW.push(function () { try { bounce(T); } catch (e) { } return false; }); } catch (e) { fail('tips-end', e); } }, 1700);
  }
  function bounce(T) {
    if (!M.k.tips || !T.cur || T.cur.out || typeof G === 'undefined' || G.state !== 'play') return;
    if (T.t < 0.25 && M.busy()) { const id = T.cur.id; T.cur = null; try { T.seen[id] = 0; } catch (e) { } if (!M.held.includes(id)) M.held.unshift(id); M.n.bounced = (M.n.bounced || 0) + 1; }
  }
  // re-order: our hook ran first (unshift) so m8's own draw then picks up T.q -> mark it current
  // stage-1 floor hints: hold the sign toast until calm
  function hookSigns() {
    if (!M.k.tips || typeof toast !== 'function' || toast._m27) return;
    const _t = toast;
    toast = function (a) {
      try {
        if (typeof LEVEL !== 'undefined' && LEVEL.signs && LEVEL.signs.some(s => s && (s.text === a || s.padText === a)) && M.busy()) {
          const s = LEVEL.signs.find(s => s && (s.text === a || s.padText === a)); if (s) { s.shown = false; M.n.signs++; return; }
        }
      } catch (e) { fail('signs', e); }
      return _t.apply(this, arguments);
    };
    for (const x of Object.keys(_t)) toast[x] = _t[x];
    toast._m27 = 1;
  }

  // ---------- 4b) photosensitivity notice: any input dismisses ----------
  function hookPhoto() {
    if (!M.k.photo) return;
    const ack = () => { try { if (document.getElementById('m21photo') && window.M21A && M21A.ackPhoto) { M21A.ackPhoto(); M.n.photo++; } } catch (e) { fail('photo', e); } };
    addEventListener('keydown', ev => { if (!document.getElementById('m21photo')) return; if (/^(Shift|Control|Alt|Meta)/.test(ev.code) || ev.repeat) return; ev.preventDefault(); ev.stopImmediatePropagation(); ack(); }, true);
    const held = {}, MSG = 'Press any key, click, or any controller button to continue.';
    setInterval(() => {
      try {
        const el = document.getElementById('m21photo'); if (!el) return;
        const p = el.querySelector('p:last-child'); if (p && p.textContent && p.textContent !== MSG) p.textContent = MSG;
        for (const g of (navigator.getGamepads ? navigator.getGamepads() : [])) {
          if (!g || !g.buttons) continue;
          for (let i = 0; i < g.buttons.length; i++) { const b = g.buttons[i], d = !!b && (b.pressed || b.value > 0.5), key = g.index + ':' + i; if (d) held[key] = 1; else if (held[key]) { delete held[key]; ack(); return; } }
        }
      } catch (e) { fail('photo2', e); }
    }, 50);
  }

  // ---------- 3) weak-machine quality ----------
  M.weak = function () {
    const c = navigator.hardwareConcurrency || 8, mem = navigator.deviceMemory || 8;
    if (c <= 2) return 'cores' + c; if (mem <= 2) return 'mem' + mem; if (c <= 4 && mem <= 4) return 'cores' + c + '+mem' + mem;
    // quick boot benchmark (~10 ms on a modest laptop): typed-array fill like the raycaster's inner loop
    const t0 = performance.now(); const a = new Uint32Array(480 * 270); let s = 0;
    for (let r = 0; r < 6; r++) for (let i = 0; i < a.length; i++) { a[i] = (i * 2654435761 + r) >>> 0; s ^= a[i]; }
    const ms = performance.now() - t0; M.bench = +ms.toFixed(1); M._s = s;
    return ms > 28 ? 'bench' + M.bench : '';
  };
  M.lowPreset = function (why) {
    try {
      if (!M.k.qual || M.low) return;
      const S = window.OPT && OPT.S; if (S && (S.m20lqual === 'high' || S.m20lqual === 'low')) return;   // the player's explicit choice wins
      M.low = true; M.n.qlow++; M.n.qwhy = why;
      if (window.M21ZP) { M21ZP.level = Math.max(M21ZP.level | 0, 2); }
      if (window.M21E) { M21E.step = 2; M27._forceHalf = true; }
      if (window.M20L) { M20L.level = Math.max(M20L.level | 0, 2); if (M20L.apply) M20L.apply(); }
    } catch (e) { fail('qual', e); }
  };
  function hookQual() {
    if (!M.k.qual) return;
    if (window.M21E && typeof M21E.stride === 'function' && !M21E.stride._m27) {
      const _s = M21E.stride; M21E.stride = function () { const r = _s.apply(this, arguments); if (M._forceHalf) { const S = window.OPT && OPT.S; if (!(S && (S.m21ray === 'full' || S.m21ray === 0 || S.m20lqual === 'high'))) { M21E.step = 2; return 2; } } return r; };
      M21E.stride._m27 = 1;
    }
    try { const w = M.weak(); if (w) M.lowPreset(w); } catch (e) { fail('weak', e); }
    // sustained over budget in play (p90 js > 20 ms for ~3 s) -> low
    if (typeof frame === 'function' && !frame._m27) {
      const _fr = frame; let bad = 0, n = 0, sum = 0;
      frame = function (now) {
        const a = performance.now(); const r = _fr.apply(this, arguments); const js = performance.now() - a;
        try {
          if (!M.low && typeof G !== 'undefined' && G.state === 'play' && !G.paused && !document.hidden && js > 0.5) {
            sum += js; n++;
            if (n >= 30) { const avg = sum / n; bad = avg > 20 ? bad + 1 : Math.max(0, bad - 1); sum = 0; n = 0; if (bad >= 6) M.lowPreset('frame' + avg.toFixed(0)); }
          }
        } catch (e) { }
        return r;
      };
      for (const x of Object.keys(_fr)) frame[x] = _fr[x];
      frame._m27 = 1;
    }
  }


  // ---------- 5) censer: the same chain censer with every sword ----------
  M.cen = () => { try { return !!(M.k.censer && typeof P !== 'undefined' && P && P.mods && P.wpn && P.mods.m20censer && P.wpn.whip === 'fire'); } catch (e) { return false; } };
  M.combo = () => { try { if (!M.cen() || !window.M20P || !M20P.ready || !M20P.current) return false; const c = M20P.current(); return !!(c && c.k !== 'censer'); } catch (e) { return false; } };
  function cTip(ctx, p) {
    const A = window.M20P && M20P.art && M20P.art.censer; const tip = A && A.tip && A.tip.img, glow = A && A.tipglow && A.tipglow.img;
    if (!tip || !p) return; const x = Math.round(p[0]), y = Math.round(p[1]), w = tip.width, h = tip.height;
    ctx.save(); if (glow) { ctx.globalAlpha = 0.7; ctx.drawImage(glow, x - (w >> 1) - 1, y - Math.round(h * 0.72) - 1); ctx.globalAlpha = 1; }
    ctx.drawImage(tip, x - (w >> 1), y - Math.round(h * 0.72)); ctx.restore(); M.n.ctip++;
  }
  function hookCenser() {
    if (!M.k.censer || M.cHooked) return !!M.cHooked;
    if (!window.M20P || !M20P.ready || !M20P.art || !M20P.art.censer || !M20P.art.censer.spr || typeof drawViewModel !== 'function') return false;
    const A = M20P.art.censer;
    const _dvm = drawViewModel;
    drawViewModel = function () {
      if (!M.combo()) return _dvm.apply(this, arguments);
      const E = Engine.imgs, T = Engine.tex, keep = [['vm_lwhandle_fire', E.vm_lwhandle_fire, T.vm_lwhandle_fire], ['vm_lwhip_fire_glow', E.vm_lwhip_fire_glow, T.vm_lwhip_fire_glow]];
      E.vm_lwhandle_fire = A.spr.img; if (A.spr.tex) T.vm_lwhandle_fire = A.spr.tex;
      if (A.glow) { E.vm_lwhip_fire_glow = A.glow.img; if (A.glow.tex) T.vm_lwhip_fire_glow = A.glow.tex; }
      const _wh = window.WFX && WFX.whipHandle;
      if (_wh) WFX.whipHandle = function (ctx2, nm) { const a = Array.prototype.slice.call(arguments); if (nm === 'vm_lwhandle_fire') a[1] = A.sprName; return _wh.apply(this, a); };
      M._cd = true; M.n.cdvm++;
      try { return _dvm.apply(this, arguments); }
      finally { M._cd = false; for (const [k2, im, tx] of keep) { E[k2] = im; T[k2] = tx; } if (_wh) WFX.whipHandle = _wh; }
    };
    for (const x of Object.keys(_dvm)) drawViewModel[x] = _dvm[x];
    if (window.WFX) for (const f of ['lash', 'coil']) if (typeof WFX[f] === 'function') {
      const _f = WFX[f]; WFX[f] = function (ctx, pts) { const r = _f.apply(this, arguments); try { if (M._cd && pts && pts.length) cTip(ctx, pts[pts.length - 1]); } catch (e) { } return r; };
    }
    if (typeof drawCoil === 'function') {
      const _dc = drawCoil;
      drawCoil = function (ctx, top, hx, hy, cv) { const r = _dc.apply(this, arguments); try { if (M._cd) cTip(ctx, [hx + 54 + 6 * (1 - cv), hy + 4 + 4 * (0.35 + 0.65 * cv) + 18 * cv]); } catch (e) { } return r; };
      for (const x of Object.keys(_dc)) drawCoil[x] = _dc[x];
    }
    if (typeof drawIcon === 'function') {
      const _di = drawIcon;
      drawIcon = function (ctx, name) { if (name === 'ic_firewhip' && M.cen() && Engine.imgs.ic_m20censer) { const a = Array.prototype.slice.call(arguments); a[1] = 'ic_m20censer'; M.n.cicon++; return _di.apply(this, a); } return _di.apply(this, arguments); };
      for (const x of Object.keys(_di)) drawIcon[x] = _di[x];
    }
    M.cHooked = 1; return true;
  }
  { let tries = 0; const iv = setInterval(() => { try { if (hookCenser() || ++tries > 600) clearInterval(iv); } catch (e) { fail('censer-h', e); clearInterval(iv); } }, 100); }

  function hookAll() {
    try { hookTips(); } catch (e) { fail('tips-h', e); }
    try { hookSigns(); } catch (e) { fail('signs-h', e); }
  }
  hookAll(); setTimeout(hookAll, 0); setTimeout(hookAll, 1500);
  setInterval(() => { if (typeof G !== 'undefined' && G.state === 'play') M.diffApply(); }, 200);
  try { hookPhoto(); } catch (e) { fail('photo-h', e); }
  setTimeout(() => { try { hookQual(); } catch (e) { fail('qual-h', e); } }, 1600);

  // ---------- 6) holy censer chain (t307u) ----------
  M.holyOn = () => { try { return !!(M.k.holy && typeof P !== 'undefined' && P && P.mods && P.wpn && P.mods.m20censer && P.wpn.whip === 'fire'); } catch (e) { return false; } };
  function holyPts(ctx, pts, amt) {
    if (!pts || pts.length < 2) return;
    const t = (typeof G !== 'undefined' && G.t) || 0, pu = 0.75 + 0.25 * Math.sin(t * 4.2), a = Math.max(0.35, Math.min(1, amt == null ? 1 : amt)) * pu;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const path = () => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); };
    path(); ctx.strokeStyle = 'rgba(70,255,130,' + (0.26 * a).toFixed(3) + ')'; ctx.lineWidth = 9; ctx.stroke();
    path(); ctx.strokeStyle = 'rgba(150,255,170,' + (0.34 * a).toFixed(3) + ')'; ctx.lineWidth = 4; ctx.stroke();
    path(); ctx.strokeStyle = 'rgba(255,248,200,' + (0.45 * a).toFixed(3) + ')'; ctx.lineWidth = 1.5; ctx.stroke();
    const lowq = window.M27 && M27.n && M27.n.qlow;
    const nm = lowq ? 3 : 6;
    for (let j = 0; j < nm; j++) { // drifting holy motes along the chain
      const u = ((t * 0.35 + j / nm) % 1), i = Math.min(pts.length - 1, Math.floor(u * (pts.length - 1))), p = pts[i];
      const rise = ((t * 1.3 + j * 0.37) % 1) * 7, al = (1 - rise / 7) * 0.55 * a;
      ctx.fillStyle = j % 2 ? 'rgba(255,245,190,' + al.toFixed(3) + ')' : 'rgba(120,255,150,' + al.toFixed(3) + ')';
      ctx.fillRect(Math.round(p[0] + Math.sin(t * 3 + j) * 2), Math.round(p[1] - rise), 2, 2);
    }
    ctx.restore(); M.n.holyg = (M.n.holyg || 0) + 1;
  }
  M.holyPts = holyPts;
  function hookHoly() {
    if (!M.k.holy || M.hHooked) return !!M.hHooked;
    if (!window.WFX || typeof WFX.lash !== 'function' || typeof WFX.coil !== 'function' || !window.M22C) return false;
    for (const f of ['lash', 'coil']) {
      const _f = WFX[f]; WFX[f] = function (ctx, pts, amt) { const r = _f.apply(this, arguments); try { if (M.holyOn()) holyPts(ctx, pts, f === 'lash' ? 1 : 0.8); } catch (e) { fail('holy-' + f, e); } return r; };
    }
    if (typeof WFX.whipHandle === 'function') {
      const _h = WFX.whipHandle; WFX.whipHandle = function (ctx, nm, hx, hy) { const r = _h.apply(this, arguments); try { if (M.holyOn() && typeof hx === 'number') {
        const t = (typeof G !== 'undefined' && G.t) || 0, a = 0.75 + 0.25 * Math.sin(t * 4.2);
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(hx, hy, 0, hx, hy, 26);
        g.addColorStop(0, 'rgba(255,248,200,' + (0.30 * a).toFixed(3) + ')'); g.addColorStop(0.45, 'rgba(90,255,140,' + (0.16 * a).toFixed(3) + ')'); g.addColorStop(1, 'rgba(60,255,120,0)');
        ctx.fillStyle = g; ctx.fillRect(hx - 26, hy - 26, 52, 52); ctx.restore(); M.n.holyh = (M.n.holyh || 0) + 1; } } catch (e) { fail('holy-h', e); } return r; };
    }
    if (window.M22C && M22C.WH && M22C.WH.censer) { M22C.WH.censer.nm = 'HOLY FLAMES'; M22C.WH.censer.fb = 'fire'; }
    M.hHooked = 1; return true;
  }
  { let tries = 0; const iv = setInterval(() => { try { if (hookHoly() || ++tries > 600) clearInterval(iv); } catch (e) { fail('holy-hook', e); clearInterval(iv); } }, 100); }

  // ---------- 7) SERAPH'S SCOURGE replaces the Net-Trident (t308u) ----------
  M.SCN = "SERAPH'S SCOURGE";
  M.sc = () => { try { return !!(M.k.scourge && typeof P !== 'undefined' && P && P.mods && P.wpn && P.mods.m20net && P.wpn.whip === 'chain'); } catch (e) { return false; } };
  function bigTip(ctx, p) {
    const A = window.M20P && M20P.art && M20P.art.censer; const tip = A && A.tip && A.tip.img, glow = A && A.tipglow && A.tipglow.img;
    if (!tip || !p) return; const S = 1.5, w = Math.round(tip.width * S), h = Math.round(tip.height * S), x = Math.round(p[0]) - (w >> 1), y = Math.round(p[1]) - Math.round(h * 0.72);
    ctx.save(); ctx.imageSmoothingEnabled = false;
    if (glow) { ctx.globalAlpha = 0.8; ctx.drawImage(glow, x - 2, y - 2, w + 4, h + 4); ctx.globalAlpha = 1; }
    ctx.drawImage(tip, x, y, w, h);
    const t = (typeof G !== 'undefined' && G.t) || 0, a = 0.8 + 0.2 * Math.sin(t * 5);
    ctx.globalCompositeOperation = 'lighter'; const cx = x + w / 2, cy = y + h * 0.55, g = ctx.createRadialGradient(cx, cy, 0, cx, cy, w * 1.1);
    g.addColorStop(0, 'rgba(255,245,190,' + (0.38 * a).toFixed(3) + ')'); g.addColorStop(0.5, 'rgba(255,215,110,' + (0.16 * a).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,200,90,0)');
    ctx.fillStyle = g; ctx.fillRect(cx - w * 1.1, cy - w * 1.1, w * 2.2, w * 2.2); ctx.restore(); M.n.sctip = (M.n.sctip || 0) + 1;
  }
  function scGlow(ctx, pts) { // heavier, gold-white glow along the chain
    if (!pts || pts.length < 2) return; const t = (typeof G !== 'undefined' && G.t) || 0, a = 0.8 + 0.2 * Math.sin(t * 5);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const path = () => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); };
    path(); ctx.strokeStyle = 'rgba(255,210,100,' + (0.22 * a).toFixed(3) + ')'; ctx.lineWidth = 14; ctx.stroke();
    path(); ctx.strokeStyle = 'rgba(255,240,170,' + (0.32 * a).toFixed(3) + ')'; ctx.lineWidth = 6; ctx.stroke();
    path(); ctx.strokeStyle = 'rgba(255,255,235,' + (0.55 * a).toFixed(3) + ')'; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
  }
  function scIcon() {
    const E = Engine.imgs, T = Engine.tex, src = E.ic_m20censer; if (!src || !src.width) return false;
    const c = document.createElement('canvas'); c.width = src.width; c.height = src.height; const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
    const g = x.createRadialGradient(c.width / 2, c.height / 2, 0, c.width / 2, c.height / 2, c.width / 2); g.addColorStop(0, 'rgba(255,235,150,0.55)'); g.addColorStop(1, 'rgba(255,220,120,0)');
    x.fillStyle = g; x.fillRect(0, 0, c.width, c.height); x.drawImage(src, 0, 0);
    x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(255,215,90,0.28)'; x.fillRect(0, 0, c.width, c.height);
    M.icNetOld = E.ic_m20nettrident; E.ic_m20nettrident = c;
    const d = x.getImageData(0, 0, c.width, c.height); if (T) T.ic_m20nettrident = { w: c.width, h: c.height, d: new Uint32Array(d.data.buffer) };
    return true;
  }
  function names() {
    const I = window.M20 && M20.FITEMS && M20.FITEMS.nettrident; if (!I) return false;
    I.name = M.SCN; I.desc = 'A seraph\'s heavy chain censer. Lashes bind foes in holy chains (45% speed, 1.5 s). Charge: SERAPH FLAMES.';
    if (typeof ALTAR !== 'undefined' && ALTAR.items) for (const it of ALTAR.items) if (it.id === 'ld_m20nettrident') it.name = 'START: ' + M.SCN;
    if (typeof UPG !== 'undefined' && UPG) for (const u of UPG) if (u && u.id === 'm20nettrident') { u.name = M.SCN; u.desc = I.desc; M.n.scupg = 1; }
    if (window.M22C && M22C.WH && M22C.WH.net) Object.assign(M22C.WH.net, { nm: 'SERAPH FLAMES', col: '#ffe9a0', rgb: [255, 235, 160], snd: 'censer_comet', fb: 'fire' });
    return true;
  }
  function hookScourge() {
    if (!M.k.scourge || M.sHooked) return !!M.sHooked;
    if (!window.M22C || !window.WFX || typeof drawViewModel !== 'function' || !window.M20P || !M20P.ready || !Engine.imgs.ic_m20censer) return false;
    if (M.k.censer && !M.cHooked) return false; // be the outer drawViewModel layer
    if (M.k.holy && !M.hHooked) return false;
    if (!names()) return false; scIcon();
    const _dvm = drawViewModel;
    drawViewModel = function () {
      if (!M.sc()) return _dvm.apply(this, arguments);
      const w = P.wpn.whip, mn = P.mods.m20net, mc = P.mods.m20censer;
      P.wpn.whip = 'fire'; P.mods.m20censer = 1; P.mods.m20net = 0; M._sc = true; M.n.scvm = (M.n.scvm || 0) + 1;
      try { return _dvm.apply(this, arguments); } finally { P.wpn.whip = w; P.mods.m20net = mn; P.mods.m20censer = mc; M._sc = false; }
    };
    for (const x of Object.keys(_dvm)) drawViewModel[x] = _dvm[x];
    for (const f of ['lash', 'coil']) { const _f = WFX[f]; WFX[f] = function (ctx, pts) { const r = _f.apply(this, arguments); try { if (M._sc && pts && pts.length) { scGlow(ctx, pts); bigTip(ctx, pts[pts.length - 1]); } } catch (e) { fail('sc-' + f, e); } return r; }; }
    if (typeof drawCoil === 'function') { const _dc = drawCoil; drawCoil = function (ctx, top, hx, hy, cv) { const r = _dc.apply(this, arguments); try { if (M._sc && typeof WFX === 'undefined') bigTip(ctx, [hx + 54, hy + 20]); } catch (e) { } return r; }; for (const x of Object.keys(_dc)) drawCoil[x] = _dc[x]; }
    if (typeof dmgNum === 'function') { const _dn = dmgNum; dmgNum = function (x, y, z, txt) { if (txt === 'NETTED' && M.k.scourge) { const a = Array.prototype.slice.call(arguments); a[3] = 'BOUND'; a[4] = '#ffe9a0'; return _dn.apply(this, a); } return _dn.apply(this, arguments); }; }
    if (typeof text === 'function' && window.M12) { // pick card said SWORD / replaces sword for these whip-slot weapons (m12a guesses the slot from the id)
      const _tx = text; text = function (ctx, str) {
        const c = M12.card;
        if (typeof str === 'string' && G.state === 'pick' && c && c.kind === 'WEAPON' && ((c.id === 'm20nettrident' && M.k.scourge) || (c.id === 'm20censer' && M.k.censer))) {
          M12.card = { kind: 'WEAPON', id: c.id + '_whip' }; M.n.sclbl = (M.n.sclbl || 0) + 1; try { return _tx.apply(this, arguments); } finally { M12.card = c; } }
        return _tx.apply(this, arguments); };
    }
    M.sHooked = 1; return true;
  }
  { let tries = 0; const iv = setInterval(() => { try { if (hookScourge() || ++tries > 900) clearInterval(iv); } catch (e) { fail('sc-hook', e); clearInterval(iv); } }, 100); }
})();
