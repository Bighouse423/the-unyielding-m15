// ===== m21y: controller fixes, weapon-art preload, crypt tomb text, net-trident art, forge-hammer flame, finisher.
// Kill: ?m21y=0 / ?m21=0 (all) | ?padfix=0 (text button back to the m21x R1 layout) | ?padalias=0 (no L1 roll / R1 swap)
//       ?setmig=0 (no settings carry-over, see m20ipub/m21wpre/m20lall) | ?artgate=0 | ?cryptfix=0 | ?trident2=0 | ?hammerfx2=0
// padfix   : the TEXT button defaults to Square and only acts while a text box or a tip is up; it can share a button
//            with a gameplay action. Tips close with the text button or Circle (glyphs follow the binds), CREATE still works.
// padalias : L1 = roll and R1 = weapon swap whenever no action is bound to them (the layout the m21w save carried).
// artgate  : the title waits for every weapon's art to be decoded before a run or the Chapel starts (no pop-in).
// cryptfix : the Baron's tomb inscription is centred in its box (it was drawn around the box's left edge).
// finclock : slow-mo, hit-stop and the finisher run on the wall clock, so a slow frame (weaker PC / HD) no longer stretches a finisher (?finclock=0 = old clamp).
(function () {
  const Q = new URLSearchParams(location.search);
  const off = Q.get('m21y') === '0' || Q.get('m21') === '0';
  const on = k => !off && Q.get(k) !== '0';
  const M = window.M21Y = {
    on: !off, padfix: on('padfix'), padalias: on('padalias') && on('padfix'), artgate: on('artgate'), cryptfix: on('cryptfix'),
    trident2: on('trident2'), hammerfx2: on('hammerfx2'), finclock: on('finclock'),
    n: { gate: 0, gated: 0, crypt: 0 }, err: [], ready: 0, t0: performance.now(), tReady: 0
  };
  function fail(tag, e) { if (M.err.length < 12) M.err.push(tag + ': ' + (e && e.message ? e.message : e)); }
  M.st = () => ({ on: M.on, padfix: M.padfix, padalias: M.padalias, artgate: M.artgate, cryptfix: M.cryptfix, trident2: M.trident2, hammerfx2: M.hammerfx2, finclock: M.finclock,
    n: Object.assign({}, M.n), err: M.err.slice(), art: M.artReady(), tReady: Math.round(M.tReady), mig: window.M21YMIG || null });

  // ================= weapon art gate =================
  const ARTMODS = ['M20N', 'M20O', 'M20P', 'M21YT'];   // M21YT = the trident2 art below
  M.artReady = function () {
    for (const k of ARTMODS) { const o = window[k]; if (o && o.on !== false && o.ready === false) return false; if (o && o.on !== false && o.ready === undefined && o.pending) return false; }
    return true;
  };
  const CAP = 15000;
  let pend = null;
  function gateWrap(name) {
    const f = window[name]; if (typeof f !== 'function' || f._m21y) return;
    const w = function () {
      const photo = M.padfix && !!document.getElementById('m21photo');
      if (M.artgate && typeof G !== 'undefined' && G.state === 'title' && (photo || (!M.artReady() && performance.now() - M.t0 < CAP))) {
        if (photo) { M.n.photoBlock = (M.n.photoBlock || 0) + 1; return; }   // a press under the notice never starts the game
        if (!pend) { pend = { name, self: this, args: arguments }; M.n.gated++; }
        return;
      }
      return f.apply(this, arguments);
    };
    for (const k of Object.keys(f)) { try { w[k] = f[k]; } catch (e) { } }   // keep other modules' hook markers (_m21r ...) so nothing re-wraps
    w._m21y = 1; window[name] = w;
    try { if (name === 'enterHub') enterHub = w; else if (name === 'newRun') newRun = w; } catch (e) { }
  }
  function gateTick() {
    if (!M.tReady && M.artReady()) M.tReady = performance.now();
    if (pend && !(M.padfix && document.getElementById('m21photo')) && (M.artReady() || performance.now() - M.t0 >= CAP)) { const p = pend; pend = null; try { (p.name === 'enterHub' ? enterHub : newRun).apply(p.self, p.args); } catch (e) { fail('gate-run', e); } }
  }
  M.pending = () => !!pend;
  function hookTitleNote() {
    if (typeof drawTitle !== 'function' || drawTitle._m21y) return;
    const _d = drawTitle;
    drawTitle = function (ctx) {
      const r = _d.apply(this, arguments);
      try { if (M.artgate && (pend || !M.artReady()) && performance.now() - M.t0 < CAP) { M.n.gate++; text(ctx, pend ? 'READYING ARMS...' : 'FORGING ARMS...', W / 2, H - 12, '#c8b880', 'center', 0.75); } } catch (e) { fail('note', e); }
      return r;
    };
    drawTitle._m21y = 1; for (const k of Object.keys(_d)) if (k[0] === '_') drawTitle[k] = _d[k];
  }

  // ================= crypt =================
  const CRYPT_OFF = [[0, -3], [3, -1], [-3, -1], [3.2, 0], [-3.2, 0], [0, 3.2], [2.5, 2.5], [-2.5, 2.5]];
  function cryptTick() {
    // the hub stair is placed on hub entry; if the unlocks landed after that (slow first load), place it now
    if (!M.cryptfix || typeof RUN === 'undefined' || !RUN.hub || !window.M20 || !M20.CRYPT || !M20.FL || M20.FL.cur) return;
    const C = M20.CRYPT; if (C.ent || !C.open || !C.open()) return;
    for (const [dx, dy] of CRYPT_OFF) {
      const x = Math.floor(10.5 + dx) + 0.5, y = Math.floor(4.5 + dy) + 0.5, c = cellAt(x, y); if (c < 0 || SOLID[c] || Math.abs(FH[c]) > 0.05) continue;
      if (Math.hypot(x - 10.5, y - 4.5) < 2.6) continue;
      C.ent = { x, y, z: floorAt(x, y) }; M.n.crypt++; break;
    }
  }

  function fixTextAct() {
    // m21x registered the TEXT action before this file loaded: point its default at Square
    try { if (M.padfix && window.M21D && M21D.pacts) for (const a of M21D.pacts) if (a[0] === 'text' && a[2] !== 2) a[2] = 2; } catch (e) { fail('act', e); }
  }
  // the photosensitivity notice (HTML, m21a) only listened to the keyboard/mouse: a controller can close it too.
  // It closes on the button's release so the same press never reaches the title menu.
  let photoIv = 0;
  function photoPad() {
    if (!M.padfix || photoIv) return;
    const held = {};
    const tick = M.photoTick = function () {
      try {
        const el = document.getElementById('m21photo');
        if (!el) { for (const k in held) delete held[k]; return; }
        const p = el.querySelector('p:last-child'); if (p && !p._m21y) { p._m21y = 1; p.textContent = 'Press Enter, click, or Cross / Circle on a controller to continue.'; }
        const l = navigator.getGamepads ? navigator.getGamepads() : [];
        for (const g of l) {
          if (!g || !g.connected || !g.buttons) continue;
          for (const i of [0, 1, 2, 9]) {
            const b = g.buttons[i], d = !!b && (typeof b === 'object' ? (b.pressed || b.value > 0.5) : b > 0.5), key = g.index + ':' + i;
            if (d) held[key] = 1;
            else if (held[key]) { delete held[key]; if (window.M21A && M21A.ackPhoto) { M21A.ackPhoto(); M.n.photo = (M.n.photo || 0) + 1; } return; }
          }
        }
      } catch (e) { fail('photo', e); }
    };
    photoIv = setInterval(tick, 16);
  }
  // ================= trident2: Net-Trident art from the original Grok concept =================
  const T2 = window.M21YT = { on: M.trident2 && !!window.M21YART, ready: false, spr: null, glow: null, sheen: null, OY: 0, CW: 0, CH: 0, n: { rot: 0, cord: 0, coil: 0 }, hooked: 0 };
  function canvFromB64(b64, cb) {
    const im = new Image();
    im.onload = function () { try { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, c.width, c.height); cb({ img: c, tex: { w: c.width, h: c.height, d: new Uint32Array(d.data.buffer) } }); } catch (e) { fail('t2img', e); cb(null); } };
    im.onerror = function () { fail('t2load', 'img'); cb(null); };
    im.src = 'data:image/png;base64,' + b64;
  }
  if (T2.on && !off) {
    const A = M21YART.net, meta = M21YART.meta || {}; T2.OY = meta.OY | 0; T2.CW = meta.CW | 0; T2.CH = meta.CH | 0;
    let left = 3; const done = () => { if (--left === 0) T2.ready = !!(T2.spr && T2.glow); };
    for (const k of ['spr', 'glow', 'sheen']) canvFromB64(A[k], r => { if (r) T2[k] = r; done(); });
  } else T2.ready = true;   // nothing to wait for
  const netActive = () => { try { if (!T2.on || !T2.spr || !window.M20P || !M20P.ready) return false; const c = M20P.current(); return !!(c && c.k === 'net' && P.off === 'whip' && !P.pistol); } catch (e) { return false; } };
  M.netActive = netActive;
  function t2Install() {
    if (!T2.on || !T2.ready || !T2.spr || !window.M20P || !M20P.ready || !M20P.art || !M20P.art.net || T2.installed) return;
    const N = M20P.art.net;
    N.spr = T2.spr; N.glow = T2.glow; if (T2.sheen) N.sheen = T2.sheen;
    Engine.imgs.vm_m20p_nethandle = T2.spr.img; Engine.tex.vm_m20p_nethandle = T2.spr.tex;
    Engine.imgs.vm_m20p_nethandle_glow = T2.glow.img; Engine.tex.vm_m20p_nethandle_glow = T2.glow.tex;
    if (T2.sheen) { Engine.imgs.vm_m20p_nethandle_sheen = T2.sheen.img; Engine.tex.vm_m20p_nethandle_sheen = T2.sheen.tex; }
    T2.installed = 1;
  }
  // the new canvas is the old 110x150 one grown by OY rows on top: every draw of it shifts its pivot by OY
  function t2Hooks() {
    if (!T2.on || T2.hooked || typeof drawRot !== 'function' || typeof drawCoil !== 'function' || typeof chainCord !== 'function') return;
    const _dr = drawRot;
    drawRot = function (ctx, img, px, py) {
      if (img && T2.installed && (img === T2.spr.img || img === T2.glow.img || (T2.sheen && img === T2.sheen.img) || (img.width === T2.CW + 20 && img.height === T2.CH + 20 && netActive()))) { T2.n.rot++; const a = Array.prototype.slice.call(arguments); a[3] = py + T2.OY; return _dr.apply(this, a); }
      return _dr.apply(this, arguments);
    };
    const _dc = drawCoil;
    drawCoil = function () { if (netActive()) { T2.n.coil++; return; } return _dc.apply(this, arguments); };   // the rope net hangs from the art itself; no chain coil
    const _cc = chainCord;
    chainCord = function (ctx, pts, amt) {
      if (!netActive()) return _cc.apply(this, arguments);
      T2.n.cord++;
      // a weighted throwing rope instead of chain links (the net bag is drawn on it by m20p's WFX.lash overlay)
      const pass = (col, grow, dy) => { ctx.fillStyle = col; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.2)); const th = Math.max(1, Math.round((3.2 - 1.6 * i / pts.length) + grow)); for (let k = 0; k < n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, y = a[1] + (b[1] - a[1]) * k / n + dy; ctx.fillRect(Math.round(x - th / 2), Math.round(y - th / 2), th, th); } } };
      pass('#1c0c06', 2, 0); pass('#7a5428', 0, 0); pass('#c8a060', -1.6, -0.5);
      ctx.fillStyle = '#3a2410'; for (let i = 2; i < pts.length; i += 2) ctx.fillRect(Math.round(pts[i][0]), Math.round(pts[i][1]), 1, 1);   // rope twist
    };
    T2.hooked = 1;
  }

  // ================= hammerfx2: fire wraps the Forgefather's hammer head =================
  const HF = window.M21YHF = { on: M.hammerfx2, n: 0, head: null, mask: null, P: [], fT: 0 };
  const hammerActive = () => { try { if (!HF.on || !window.M20P || !M20P.ready) return false; const c = M20P.current(); return !!(c && c.k === 'hammer'); } catch (e) { return false; } };
  function headOf(name) {
    if (HF.head && HF.head.name === name) return HF.head;
    const T = Engine.tex[name], im = Engine.imgs[name]; if (!T || !im) return null;
    let y0 = -1, y1 = -1, x0 = 1e9, x1 = -1;
    for (let y = 0; y < T.h; y++) { let w = 0, a = 1e9, b = -1; for (let x = 0; x < T.w; x++) if (T.d[y * T.w + x] >>> 24) { w++; if (x < a) a = x; if (x > b) b = x; } if (w > T.w * 0.55) { if (y0 < 0) y0 = y; y1 = y; if (a < x0) x0 = a; if (b > x1) x1 = b; } }
    if (y0 < 0) return null;
    // perimeter sample of the head (image px), top + sides + under-lip, used for the flame licks
    const per = [];
    for (let x = x0 + 2; x <= x1 - 2; x += 7) per.push([x, y0, 0]);
    for (let y = y0 + 4; y <= y1; y += 8) { per.push([x0, y, 1]); per.push([x1, y, 1]); }
    for (let x = x0 + 4; x <= x1 - 4; x += 12) per.push([x, y1, 2]);
    // ember glow: the head only, tinted hot
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d');
    x.drawImage(im, 0, 0, im.width, y1 + 2, 0, 0, im.width, y1 + 2); x.clearRect(0, 0, im.width, Math.max(0, y0 - 1));
    x.globalCompositeOperation = 'source-in'; const g = x.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, '#ff9a20'); g.addColorStop(0.6, '#ff5a08'); g.addColorStop(1, '#ffd060'); x.fillStyle = g; x.fillRect(0, 0, c.width, c.height);
    HF.head = { name, y0, y1, x0, x1, per, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 }; HF.mask = c;
    return HF.head;
  }
  function hammerFX(ctx, name, X, Y, R, S, VFY_, t) {
    const hd = headOf(name); if (!hd) return false;
    HF.n++;
    const now = performance.now() / 1000, dt = Math.min(0.05, Math.max(0, now - HF.fT)); HF.fT = now;
    const sw = !!(P.sw || G.finisher), cs = Math.cos(R), sn = Math.sin(R), vf = VFY_ || 1;
    const scr = (ix, iy) => { const u = (ix - SW_PIV[0]) * S, v = (iy - SW_PIV[1]) * S * vf; return [X + u * cs - v * sn, Y + u * sn + v * cs]; };
    const c0 = scr(hd.cx, hd.cy), hw = (hd.x1 - hd.x0) * S * 0.5, hh = (hd.y1 - hd.y0) * S * 0.5;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    // ember-hot head
    drawRot(ctx, HF.mask, SW_PIV[0], SW_PIV[1], X, Y, R, S, (sw ? 0.2 : 0.1) + 0.05 * Math.sin(t * 6.3), 'lighter', vf);
    // heat haze hugging the head (not above it)
    for (let i = 0; i < 3; i++) { ctx.globalAlpha = 0.05 + 0.025 * Math.sin(t * 8 + i * 2); ctx.fillStyle = i ? '#ff5a00' : '#ff9a30'; ctx.beginPath(); ctx.ellipse(c0[0], c0[1], hw * (1.12 + 0.12 * i), hh * (1.2 + 0.15 * i), R, 0, TAU); ctx.fill(); }
    // flame licks all round the head: short tongues on the top face, tongues curling up the sides and from under the lip
    const per = hd.per;
    for (let i = 0; i < per.length; i++) {
      const q = per[i], p = scr(q[0], q[1]);
      const fl = 0.6 + 0.4 * Math.sin(t * 17 + i * 2.3) * Math.sin(t * 7.3 + i * 1.1);
      const hgt = (q[2] === 0 ? 7 + 5 * fl : q[2] === 1 ? 9 + 7 * fl : 6 + 5 * fl) * (sw ? 1.25 : 1), wd = 2.2 + 1.1 * fl, lean = Math.sin(t * 5 + i) * 2.2 + (q[2] === 1 ? (q[0] < hd.cx ? -1.5 : 1.5) : 0);
      ctx.globalAlpha = 0.55; ctx.fillStyle = '#ff4a08';
      ctx.beginPath(); ctx.moveTo(p[0] - wd, p[1]); ctx.quadraticCurveTo(p[0] - wd * 0.6 + lean * 0.5, p[1] - hgt * 0.6, p[0] + lean, p[1] - hgt); ctx.quadraticCurveTo(p[0] + wd * 0.6 + lean * 0.5, p[1] - hgt * 0.6, p[0] + wd, p[1]); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 0.7; ctx.fillStyle = '#ffd060'; const h2 = hgt * 0.55, w2 = wd * 0.5;
      ctx.beginPath(); ctx.moveTo(p[0] - w2, p[1]); ctx.quadraticCurveTo(p[0] + lean * 0.3, p[1] - h2 * 0.7, p[0] + lean * 0.6, p[1] - h2); ctx.quadraticCurveTo(p[0] + lean * 0.3, p[1] - h2 * 0.7, p[0] + w2, p[1]); ctx.closePath(); ctx.fill();
    }
    // embers shed from the head's surface
    const rate = (sw ? 260 : 120) * dt; let nE = Math.floor(rate) + (Math.random() < rate % 1 ? 1 : 0);
    while (nE-- > 0) { const q = per[(Math.random() * per.length) | 0], p = scr(q[0], q[1]); HF.P.push({ x: p[0] + rand(-2, 2), y: p[1], vx: rand(-14, 14) + (sw ? rand(-30, 30) : 0), vy: rand(-46, -18), t: 0, life: rand(0.2, 0.5), s: Math.random() < 0.4 ? 2 : 1 }); }
    for (let i = HF.P.length - 1; i >= 0; i--) {
      const q = HF.P[i]; q.t += dt; if (q.t > q.life) { HF.P.splice(i, 1); continue; }
      q.x += q.vx * dt; q.y += q.vy * dt; q.vy -= 30 * dt; const k = q.t / q.life;
      ctx.globalAlpha = (1 - k) * 0.95; ctx.fillStyle = k < 0.25 ? '#fff4c0' : k < 0.5 ? '#ffb030' : k < 0.8 ? '#ff5a10' : '#b01800';
      const s2 = Math.max(1, Math.round(q.s * (1 - k * 0.6))); ctx.fillRect(Math.round(q.x - s2 / 2), Math.round(q.y - s2), s2, s2 + 1);
    }
    if (HF.P.length > 160) HF.P.splice(0, HF.P.length - 160);
    ctx.restore();
    return true;
  }
  function hfHook() {
    if (!HF.on || HF.hooked || typeof window.wpnFX !== 'function' || !window.M20P || !M20P.ready) return;
    const _w = window.wpnFX;
    const w = function (ctx, name, kind, X, Y, R, S, VFY_, t) {
      if (kind === 'fire' && hammerActive()) {
        // sheen + surface sparkle from the base layer, then the wrapped fire instead of the blade-long column
        _w.call(this, ctx, name, 'm21yhammer', X, Y, R, S, VFY_, t);
        try { if (hammerFX(ctx, name, X, Y, R, S, VFY_, t)) return; } catch (e) { fail('hfx', e); }
        return _w.apply(this, arguments);
      }
      return _w.apply(this, arguments);
    };
    window.wpnFX = w; try { wpnFX = w; } catch (e) { }
    HF.hooked = 1;
  }

  function hookAll() {
    fixTextAct(); photoPad();
    gateWrap('enterHub'); gateWrap('newRun'); hookTitleNote();
    if (typeof frameInner === 'function' && !frameInner._m21y) {
      const _fi = frameInner;
      frameInner = function () { try { if (M.photoTick) M.photoTick(); gateTick(); if (!T2.installed) t2Install(); if (!T2.hooked) t2Hooks(); if (!HF.hooked) hfHook(); } catch (e) { fail('gtick', e); } const r = _fi.apply(this, arguments); try { if (G.state === 'play' && !G.paused) cryptTick(); } catch (e) { fail('ctick', e); } return r; };
      frameInner._m21y = 1; for (const k of Object.keys(_fi)) if (k[0] === '_') frameInner[k] = _fi[k];
    }
    M.ready = 1;
  }
  if (off) { M.ready = 1; return; }
  setTimeout(function () { try { hookAll(); } catch (e) { fail('late', e); } }, 0);
  setTimeout(function () { try { hookAll(); } catch (e) { fail('late2', e); } }, 1300);
})();
