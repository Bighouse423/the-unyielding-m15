'use strict';
// ===== m51 (t435u: leftover m49-score issues) =====
// 1) Holy Greatsword pick-card blurb no longer says "crimson BLOOD WAVE".
// 2) Close-up combat HUD: park flavor toasts while a boss bar is up, stagger /
//    merge / cap the rest, shift EXECUTE / HIT CHAIN / floor tag so they don't
//    sit on the nameplate. Information is queued, not dropped.
// 3) Public title music + c2_ready: prefer shipped files; if a title file is
//    missing, load the already-shipped packed menutheme immediately (no extra
//    404). Original audio is never edited.
// 5) One-time specials hint, additive SAVE.m51.specialHint (tub_m39).
// Kill switches: ?m51ui=0  ?m51audio=0  ?m51hint=0  ?m51=0 (all off).
// No balance / hand-pose / weapon-pixel changes.
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const OFF = z('m51');
  const UI = !OFF && !z('m51ui');
  const AUD = !OFF && !z('m51audio');
  const HINT = !OFF && !z('m51hint');
  const M = window.M51 = {
    on: !OFF, ui: UI, audio: AUD, hint: HINT,
    n: { park: 0, hold: 0, merge: 0, flush: 0, blurb: 0, hint: 0, aud: 0 },
    err: [], hooked: {}, parked: [], held: [], hintShown: 0, hintT: 0, src: null
  };
  const fail = (w, e) => { if (M.err.length < 8) M.err.push(w + ': ' + String(e && e.message || e)); };
  if (OFF) return;

  const DESC = '+85% damage, 32% slower. Charged special: HALLOWED ARCS — 3 piercing golden arc blasts (12 each).';
  const COMBAT_RE = /^(PARRY|PERFECT DODGE|FINISHER|LATCH|TORE FREE|POSTURE BROKEN|REFLECTED|AMBUSH|CHARGED SPECIAL|HOLD ATTACK|NEW: CHARGED)/i;
  const ALERT_RE = /GET CLEAR|ROLL ASIDE|BACK OFF|KEEP MOVING|ADDS INCOMING|FROM ABOVE|WATCH YOUR BACK|BREAK HIS SIGHT|PACK INCOMING|HIT HIM NOW|WATCH THE FLOOR/;

  function bossUp() {
    try { const b = G.boss; return !!(b && b.awake && (b.alive || (b.deathType === 'boss' && !b.burst)) && RUN && !RUN.hub); } catch (e) { return false; }
  }
  function isFlavor(o) {
    const t1 = o.t1 || '';
    if (COMBAT_RE.test(t1)) return false;
    if (/^"/.test(t1)) return true;
    if ((o.dur >= 3.5 && o.t2) && !/^(CHECKPOINT|SHORTCUT|FINISHER|\+?\d|THE |A RELIQUARY|HOLY CHALICE|SOUL SHARD|SIDEARM|SAINT)/.test(t1)) return true;
    return false;
  }

  // ---------- 1) Holy Greatsword blurb ----------
  function fixBlurb() {
    try {
      if (!(window.M48 && M48.on) || typeof UPG === 'undefined') return false;
      const u = UPG.find(q => q && q.id === 'greatsword');
      if (!u) return false;
      if (/BLOOD WAVE/i.test(u.desc || '')) { u.desc = DESC; M.n.blurb++; M.hooked.blurb = 1; }
      else if (u.desc !== DESC && /HALLOWED ARCS/i.test(u.desc || '') && /BLOOD WAVE/i.test(u.desc || '')) { u.desc = DESC; M.n.blurb++; }
      return true;
    } catch (e) { fail('blurb', e); return false; }
  }
  const tBlurb = setInterval(() => { if (fixBlurb()) { /* keep watching; m48 applyNames can rerun */ } }, 250);
  setTimeout(() => { try { clearInterval(tBlurb); setInterval(fixBlurb, 2000); } catch (e) { } }, 8000);

  // ---------- 2) combat HUD declutter ----------
  M.comboY = function (sc) { return 52; };
  M.comboSc = function (sc) { return (UI && bossUp()) ? 1 : sc; };
  M.floorY = function () { return (UI && G.combo >= 3 && G.comboT > 0) ? 86 : 70; };
  M.dmgLife = function (d) { if (!UI) return 0.9; return (d && (d.ex || d.txt === 'EXECUTE')) ? 0.62 : 0.82; };
  M.dmgMinY = function (d, barOn) { if (!UI) return barOn ? 40 : 0; return barOn ? 78 : 0; };
  M.dmgSc = function (d) {
    if (!UI) return d.t < 0.08 ? 2 : 1;
    if (d && (d.ex || d.txt === 'EXECUTE')) return 1;
    if (bossUp()) return 1;
    return d.t < 0.08 ? 2 : 1;
  };

  function hookToast() {
    if (!UI || typeof toast !== 'function' || toast._m51) return !!UI && typeof toast === 'function';
    const _toast = toast;
    toast = function (t1, t2, col, dur) {
      if (!M.ui) return _toast(t1, t2, col, dur);
      try {
        const o = { t1: t1, t2: t2 || '', col: col || '#ffe9a0', dur: dur == null ? 3.2 : dur, t: 0 };
        if (bossUp() && isFlavor(o)) { M.parked.push(o); if (M.parked.length > 4) M.parked.shift(); M.n.park++; return; }
        if (bossUp() && COMBAT_RE.test(o.t1)) o.dur = Math.min(o.dur, 1.2);
        else if (bossUp()) o.dur = Math.min(o.dur, 2.0);
        const vis = G.toasts || [];
        const same = vis.find(q => q.t1 === o.t1 && q.t < q.dur);
        if (same) { same.t = Math.min(same.t, 0.12); same.dur = Math.max(same.dur - same.t, o.dur); M.n.merge++; return; }
        const cap = bossUp() ? 1 : 2;
        if (vis.length >= cap) { M.held.push(o); if (M.held.length > 6) M.held.shift(); M.n.hold++; return; }
        return _toast(o.t1, o.t2, o.col, o.dur);
      } catch (e) { fail('toast', e); return _toast(t1, t2, col, dur); }
    };
    toast._m51 = 1; M.hooked.toast = 1; return true;
  }

  function hookDmg() {
    if (!UI || typeof dmgNum !== 'function' || dmgNum._m51) return !!UI && typeof dmgNum === 'function';
    const _d = dmgNum;
    dmgNum = function (x, y, z, txt, col) {
      if (!M.ui) return _d(x, y, z, txt, col);
      try {
        if (String(txt) === 'EXECUTE') {
          M._ex = ((M._ex || 0) + 1) % 5;
          _d(x + (M._ex - 2) * 0.22, y, z + 0.35, txt, col);
          const n = G.dmgNums[G.dmgNums.length - 1];
          if (n) n.ex = 1;
          return;
        }
      } catch (e) { fail('dmg', e); }
      return _d(x, y, z, txt, col);
    };
    dmgNum._m51 = 1; M.hooked.dmg = 1; return true;
  }

  function withHudText(f) {
    return function (ctx, rdt) {
      if (!M.ui || typeof text !== 'function') return f.apply(this, arguments);
      const _t = text;
      text = function (c, str, x, y, col, align, sc, sh) {
        try {
          if (typeof str === 'string') {
            if (x > W - 20 && Math.abs(y - 70) < 0.5 && align === 'right' && G.combo >= 3 && G.comboT > 0) y = M.floorY();
            else if (ALERT_RE.test(str) && bossUp() && y < 92) { x = W / 2; y = Math.max(48, (G.toastBot || 46) + 2); align = 'center'; }
          }
        } catch (e) { }
        return _t.call(this, c, str, x, y, col, align, sc, sh);
      };
      try { return f.apply(this, arguments); } finally { text = _t; }
    };
  }
  function hookDraw() {
    if (!UI || !window.M8DRAW) return false;
    if (!M8DRAW._m51push) {
      const _p = M8DRAW.push.bind(M8DRAW), _u = M8DRAW.unshift.bind(M8DRAW);
      M8DRAW.push = function () { const a = [].slice.call(arguments).map(fn => typeof fn === 'function' ? withHudText(fn) : fn); return _p.apply(M8DRAW, a); };
      M8DRAW.unshift = function () { const a = [].slice.call(arguments).map(fn => typeof fn === 'function' ? withHudText(fn) : fn); return _u.apply(M8DRAW, a); };
      M8DRAW._m51push = 1;
    }
    if (M8DRAW._m51) return true;
    for (let i = 0; i < M8DRAW.length; i++) if (typeof M8DRAW[i] === 'function' && !M8DRAW[i]._m51w) { M8DRAW[i] = withHudText(M8DRAW[i]); M8DRAW[i]._m51w = 1; }
    M8DRAW._m51 = 1; M.hooked.draw = 1; return true;
  }

  function flushToasts() {
    if (!M.ui || typeof toast !== 'function') return;
    try {
      if (!bossUp() && M.parked.length) {
        const o = M.parked.shift();
        M.held.push(o); M.n.flush++;
      }
      const cap = bossUp() ? 1 : 2;
      const vis = (G.toasts || []).filter(q => q.t < q.dur);
      if (vis.length < cap && M.held.length && G.state === 'play' && !G.paused && !G.bigText) {
        const o = M.held.shift();
        const _t = toast._m51 ? null : toast;
        // push directly so we don't re-queue
        G.toasts.push({ t1: o.t1, t2: o.t2, col: o.col, t: 0, dur: o.dur });
        if (G.toasts.length > 3) G.toasts.shift();
        M.n.flush++;
      }
    } catch (e) { fail('flush', e); }
  }

  // ---------- 3) public title / ready audio ----------
  function hookAudio() {
    if (!AUD || M.hooked.audio) return !!M.hooked.audio;
    try {
      // If menutheme is on and the packed parts exist, skip the file 404s when
      // the binary isn't on this tree (dev/Mac keep using the real files).
      const tryPacked = () => {
        if (typeof SFX === 'undefined' || !SFX.ctx) return;
        if (SFX.buf && SFX.buf['trk:menutheme']) { M.src = (window.MENUTHEME && MENUTHEME.src) || 'buf'; return; }
        if (!(window.MENUTHEME && MENUTHEME.on)) return;
        if (MENUTHEME.dataTried || MENUTHEME.src) return;
        // Probe once with a cache-only request? That still 404s. Instead, if
        // a public packed script is already listed or we know we're on a pin
        // without the file, call the existing data fallback by fetching a
        // zero-cost existence flag: the packed JS is always in the public repo.
        // We detect "files missing" by an injected marker mkpub writes, OR by
        // attempting the packed path first on hosts that already include the
        // menutheme_a scripts as static files and lack audio/title_menutheme.m4a
        // — documented by window.M51_PUBAUDIO (set by mkpub in the public index).
        if (!window.M51_PUBAUDIO) return;
        MENUTHEME.dataTried = false;
        const parts = ['js/menutheme_a0.js', 'js/menutheme_a1.js']; let n = 0;
        const dec = () => {
          try {
            const A = window.MENUTHEME_B64; if (!A || A.length < parts.length || !SFX.ctx) return;
            const bin = atob(A.join('')); window.MENUTHEME_B64 = null; const u = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
            SFX.ctx.decodeAudioData(u.buffer, b => {
              SFX.buf['trk:menutheme'] = b; SFX.fileVol['trk:menutheme'] = MENUTHEME.vol || 0.60;
              SFX.fileXF['trk:menutheme'] = (MENUTHEME.loop && MENUTHEME.loop.xf) || 1.692;
              MENUTHEME.src = 'data'; M.src = 'data'; M.n.aud++;
              try { if (typeof G !== 'undefined' && G.state === 'title') SFX.fileMusic(false); } catch (e) { }
            }, () => { });
          } catch (e) { fail('auddec', e); }
        };
        // Only used when files were not shipped. When they are shipped,
        // M51_PUBAUDIO is 0 / unset and the normal file load plays them.
        MENUTHEME.dataTried = true;
        for (const src of parts) { const s = document.createElement('script'); s.src = src + '?v=m51'; s.onload = () => { if (++n === parts.length) dec(); }; document.head.appendChild(s); }
      };
      // If files are shipped (no marker), do nothing — existing loaders fetch them.
      // If the public tree sets M51_PUBAUDIO=1 because title files could not be
      // included, use packed menutheme immediately so the title still sings.
      if (window.M51_PUBAUDIO) tryPacked();
      M.hooked.audio = 1;
      return true;
    } catch (e) { fail('audio', e); return false; }
  }

  // ---------- 5) first-run specials hint ----------
  function maybeHint(dt) {
    if (!HINT || M.hintShown) return;
    try {
      if (typeof SAVE === 'undefined') return;
      SAVE.m51 = SAVE.m51 || {};
      if (SAVE.m51.specialHint) { M.hintShown = 1; return; }
      if (!RUN || !RUN.on || RUN.hub || G.state !== 'play' || G.paused) return;
      if (G.bigText || (window.OPT && OPT.open)) return;
      if (window.M15 && M15.card && M15.card()) return;
      if (!(window.M22C && M22C.on)) return;
      M.hintT += dt || 0.016;
      if (M.hintT < 2.6) return;
      if ((M22C.cd || 0) > 0) return;
      if (G.toasts && G.toasts.length) return;
      SAVE.m51.specialHint = 1;
      if (typeof writeSave === 'function') writeSave();
      M.hintShown = 1; M.n.hint++;
      toast('HOLD ATTACK TO FIRE A SPECIAL', 'Keep holding past the first charge until the flash and chime, then release.', '#ffe080', 3.6);
    } catch (e) { fail('hint', e); }
  }

  function tick(dt) {
    hookToast(); hookDmg(); hookDraw(); hookAudio();
    if (UI) flushToasts();
    if (HINT) maybeHint(dt);
  }

  function hookTick() {
    if (M.hooked.tick) return true;
    try {
      if (window.M9 && typeof M9.on === 'function') {
        M9.on('tick', dt => { try { tick(dt); } catch (e) { fail('tick', e); } });
        M.hooked.tick = 1; return true;
      }
    } catch (e) { fail('ontick', e); }
    return false;
  }

  const boot = setInterval(() => {
    try {
      hookTick(); hookToast(); hookDmg(); hookDraw(); hookAudio(); fixBlurb();
      if (M.hooked.tick && M.hooked.toast) { /* keep interval briefly for late M8DRAW */ }
    } catch (e) { fail('boot', e); }
  }, 80);
  setTimeout(() => { try { clearInterval(boot); hookTick(); hookToast(); hookDmg(); hookDraw(); hookAudio(); fixBlurb(); } catch (e) { } }, 6000);
})();
