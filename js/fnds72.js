// ===== fndS72a: Full widescreen mobile/tablet (iPhone, iPad, Android) + complete Web Gamepad controller support =====
// Kill switch: ?fndS72=0 disables everything cleanly.
// Zero FPS cost on desktop: no per-frame allocations, no render/collectSprites wrappers, desktop resize() untouched.
(function () {
  'use strict';
  const q = (typeof location !== 'undefined' && location.search) || '';
  if (/[?&]fndS72=0(?:&|$)/.test(q)) {
    window.FNDS72 = { on: false, ver: 'fndS72a' };
    return;
  }

  const ua = (typeof navigator !== 'undefined' && navigator.userAgent) || '';
  const forceMob = /[?&]fndS72mob=1(?:&|$)/.test(q);
  const isiOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);
  const hasTouch = (navigator.maxTouchPoints > 0) || ('ontouchstart' in window) ||
    (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches);
  const shortSide = () => Math.min(window.innerWidth || screen.width || 9999, window.innerHeight || screen.height || 9999);
  const isMobile = forceMob || isiOS || isAndroid || /Mobile|Tablet/i.test(ua) || (hasTouch && shortSide() <= 1100);
  const isPhone = isMobile && shortSide() < 600;
  const isTablet = isMobile && !isPhone;
  const standalone = (typeof navigator !== 'undefined' && navigator.standalone === true) ||
    (typeof matchMedia === 'function' && matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches);

  const S72 = window.FNDS72 = {
    on: true,
    ver: 'fndS72a',
    isMobile,
    isPhone,
    isTablet,
    isiOS,
    isAndroid,
    standalone,
    portrait: false,
    widescreen: false,
    padConnected: false,
    audioUnlocked: false,
    fit: null,
    err: []
  };

  // Disable legacy m21y L1=roll/R1=swap alias so LB=Block/Parry and RB=Throw/Secondary work cleanly
  try { if (window.M21Y) M21Y.padalias = false; } catch (e) {}

  // ---------- 1. Reliable iOS Safari / Android Chrome Audio Unlock ----------
  function unlockAudio() {
    try {
      if (typeof SFX !== 'undefined' && SFX.init) SFX.init();
      const ctx = typeof SFX !== 'undefined' && SFX.ctx;
      if (ctx) {
        if (ctx.state === 'suspended' && ctx.resume) {
          const p = ctx.resume();
          if (p && p.then) p.then(() => { S72.audioUnlocked = ctx.state === 'running'; updateAudioBtn(); }).catch(() => {});
        }
        S72.audioUnlocked = ctx.state === 'running';
      }
    } catch (e) { S72.err.push('audio:' + e); }
    updateAudioBtn();
    return S72.audioUnlocked;
  }

  function requestFS() {
    if (!isMobile || standalone || isiOS) return false;
    const el = document.documentElement;
    const fn = el && (el.requestFullscreen || el.webkitRequestFullscreen || el.webkitRequestFullScreen);
    if (!fn) return false;
    try {
      const p = fn.call(el);
      if (p && p.catch) p.catch(() => {});
      return true;
    } catch (e) { return false; }
  }

  // ---------- 2. Mobile / Tablet Full-Bleed Widescreen Layout ----------
  let rotateEl = null;
  let padEl = null;
  let audioBtnEl = null;
  let cssInjected = false;

  function injectMobileCSS() {
    if (cssInjected || !document.head) return;
    cssInjected = true;
    const st = document.createElement('style');
    st.id = 'fnds72-css';
    st.textContent = [
      'html.fnds72-mob, html.fnds72-mob body { margin:0; padding:0; width:100vw; height:100dvh; height:100svh; background:#0a080c; overflow:hidden; touch-action:none; overscroll-behavior:none; -webkit-user-select:none; user-select:none; -webkit-touch-callout:none; -webkit-tap-highlight-color:transparent; }',
      'html.fnds72-mob #wrap { position:fixed; inset:0; width:100vw; height:100dvh; padding:0 !important; display:flex; align-items:center; justify-content:center; background:#0a080c; overflow:hidden; }',
      'html.fnds72-mob #screen { image-rendering:pixelated; image-rendering:crisp-edges; box-shadow:none; display:block; touch-action:none; }',
      '#fnds72-rotate-overlay, #fnds72-pad-overlay { position:fixed; inset:0; z-index:2147483500; display:none; align-items:center; justify-content:center; background:radial-gradient(ellipse at center, rgba(22,10,30,0.92) 0%, rgba(8,5,12,0.97) 100%); font-family:"Georgia","Times New Roman",serif; color:#f2e4c8; padding:max(10px,env(safe-area-inset-top)) max(14px,env(safe-area-inset-right)) max(10px,env(safe-area-inset-bottom)) max(14px,env(safe-area-inset-left)); box-sizing:border-box; }',
      '#fnds72-rotate-overlay { z-index:2147483600; }',
      '.fnds72-card { width:min(760px, 94vw); max-height:92dvh; overflow:hidden; background:linear-gradient(180deg, rgba(20,11,28,0.96) 0%, rgba(11,7,16,0.98) 100%); border:1.5px solid #9c2b48; box-shadow:0 0 0 1px rgba(232,200,112,0.28) inset, 0 12px 42px rgba(0,0,0,0.85), 0 0 30px rgba(156,43,72,0.28); border-radius:8px; padding:14px 20px; text-align:center; box-sizing:border-box; }',
      '.fnds72-eyebrow { font-family:monospace; font-size:10px; letter-spacing:0.28em; color:#c89e5a; text-transform:uppercase; margin-bottom:4px; }',
      '.fnds72-title { font-size:clamp(18px, 3.2vw, 26px); font-weight:700; letter-spacing:0.14em; color:#f7df9e; text-shadow:0 2px 10px rgba(184,48,80,0.55); margin:0 0 4px 0; text-transform:uppercase; }',
      '.fnds72-sub { font-family:monospace; font-size:clamp(10px, 1.5vw, 12px); color:#b9a4cc; letter-spacing:0.06em; margin:0 0 10px 0; }',
      '.fnds72-grid { display:grid; grid-template-columns:repeat(4, minmax(0, 1fr)); gap:6px 8px; margin:8px 0 12px 0; text-align:left; }',
      '.fnds72-pill { background:rgba(34,18,46,0.78); border:1px solid rgba(176,120,210,0.26); border-radius:4px; padding:5px 7px; font-family:monospace; font-size:10.5px; line-height:1.25; color:#e6d8f2; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }',
      '.fnds72-pill b { color:#f5cf74; font-weight:700; margin-right:4px; }',
      '.fnds72-btn { display:inline-block; background:linear-gradient(180deg, #7e1f3a 0%, #521126 100%); color:#fce8b2; border:1px solid #d4a656; border-radius:5px; padding:7px 18px; font-family:monospace; font-size:11.5px; font-weight:700; letter-spacing:0.12em; cursor:pointer; text-transform:uppercase; box-shadow:0 2px 12px rgba(0,0,0,0.5); }',
      '.fnds72-btn.ok { background:linear-gradient(180deg, #1f5438 0%, #123322 100%); border-color:#68d494; color:#c8ffe0; }',
      '.fnds72-foot { font-family:monospace; font-size:10px; color:#8d7aa3; letter-spacing:0.05em; margin-top:8px; }',
      '@keyframes fnds72-tilt { 0%,100% { transform:rotate(0deg); } 45%,70% { transform:rotate(-90deg); } }',
      '.fnds72-rot-svg { width:64px; height:64px; margin:6px auto 10px auto; display:block; animation:fnds72-tilt 2.4s ease-in-out infinite; }',
      '@media (max-height: 410px) { .fnds72-card { padding:10px 16px; } .fnds72-grid { gap:4px 6px; margin:6px 0 8px 0; } .fnds72-pill { padding:4px 6px; font-size:10px; } .fnds72-foot { margin-top:5px; } }'
    ].join('\n');
    document.head.appendChild(st);
    document.documentElement.classList.add('fnds72-mob');
  }

  function suppressLegacyMobileOverlays() {
    if (!isMobile) return;
    try {
      const a = document.getElementById('m19padhint'); if (a) a.remove();
      const b = document.getElementById('m19tap'); if (b) b.remove();
      if (window.M19 && M19.mob) { M19.mob.prompt = null; M19.mob.tap = null; }
    } catch (e) {}
  }

  function ensureOverlays() {
    if (!isMobile || !document.body) return;
    injectMobileCSS();
    suppressLegacyMobileOverlays();

    if (!rotateEl) {
      rotateEl = document.createElement('div');
      rotateEl.id = 'fnds72-rotate-overlay';
      rotateEl.setAttribute('role', 'dialog');
      rotateEl.setAttribute('aria-label', 'Rotate to Landscape');
      rotateEl.innerHTML =
        '<div class="fnds72-card" style="max-width:340px;padding:24px 20px">' +
          '<div class="fnds72-eyebrow">THE UNYIELDING</div>' +
          '<svg class="fnds72-rot-svg" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">' +
            '<rect x="20" y="8" width="24" height="44" rx="4" stroke="#f7df9e" stroke-width="2.5" fill="rgba(156,43,72,0.22)"/>' +
            '<circle cx="32" cy="46" r="2" fill="#f7df9e"/>' +
            '<path d="M12 36C9 28 11 18 18 13" stroke="#c89e5a" stroke-width="2" stroke-linecap="round"/>' +
            '<path d="M14 11L19 12.5L17 17.5" stroke="#c89e5a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
          '</svg>' +
          '<h2 class="fnds72-title">Rotate to Landscape</h2>' +
          '<p class="fnds72-sub">THE UNYIELDING plays in full widescreen with a Bluetooth or USB-C controller.</p>' +
        '</div>';
      document.body.appendChild(rotateEl);
    }

    if (!padEl) {
      padEl = document.createElement('div');
      padEl.id = 'fnds72-pad-overlay';
      padEl.setAttribute('role', 'dialog');
      padEl.setAttribute('aria-label', 'Connect a Controller');
      const iosTip = isiOS && !standalone
        ? '<div class="fnds72-foot">iPhone / iPad Fullscreen: Safari Share &rarr; Add to Home Screen</div>'
        : '<div class="fnds72-foot">Press any button on your controller to begin</div>';
      padEl.innerHTML =
        '<div class="fnds72-card">' +
          '<div class="fnds72-eyebrow">THE UNYIELDING &middot; WIDESCREEN CONTROLLER EDITION</div>' +
          '<h2 class="fnds72-title">Connect a Controller</h2>' +
          '<p class="fnds72-sub">Pair via Bluetooth or USB-C &mdash; Xbox &middot; PlayStation &middot; Backbone &middot; Switch Pro &middot; MFi</p>' +
          '<div class="fnds72-grid">' +
            '<div class="fnds72-pill"><b>L-STICK</b>Move / Strafe</div>' +
            '<div class="fnds72-pill"><b>R-STICK</b>Camera Look</div>' +
            '<div class="fnds72-pill"><b>RT / R2</b>Primary Attack</div>' +
            '<div class="fnds72-pill"><b>LT / LB</b>Block / Parry</div>' +
            '<div class="fnds72-pill"><b>RB / X</b>Throw / Special</div>' +
            '<div class="fnds72-pill"><b>B / &bigcirc;</b>Roll / Dash</div>' +
            '<div class="fnds72-pill"><b>A / &times;</b>Jump / Confirm</div>' +
            '<div class="fnds72-pill"><b>Y / D-PAD</b>Switch Weapon</div>' +
          '</div>' +
          '<button type="button" id="fnds72-audio-btn" class="fnds72-btn">Tap to Unlock Audio</button>' +
          iosTip +
        '</div>';
      document.body.appendChild(padEl);
      audioBtnEl = document.getElementById('fnds72-audio-btn');
      const onTap = ev => {
        ev.preventDefault();
        ev.stopPropagation();
        unlockAudio();
        requestFS();
      };
      if (audioBtnEl) {
        audioBtnEl.addEventListener('pointerdown', onTap);
        audioBtnEl.addEventListener('touchend', onTap, { passive: false });
        audioBtnEl.addEventListener('click', onTap);
      }
      padEl.addEventListener('pointerdown', onTap);
      padEl.addEventListener('touchend', onTap, { passive: false });
    }
  }

  function updateAudioBtn() {
    if (!audioBtnEl) return;
    if (S72.audioUnlocked) {
      audioBtnEl.classList.add('ok');
      audioBtnEl.textContent = 'Audio Ready — Press Any Controller Button';
    } else {
      audioBtnEl.classList.remove('ok');
      audioBtnEl.textContent = 'Tap to Unlock Audio';
    }
  }

  function isPadConnected() {
    if (typeof PAD !== 'undefined' && PAD.connected) return true;
    try {
      const list = navigator.getGamepads ? navigator.getGamepads() : null;
      if (list) {
        for (let i = 0; i < list.length; i++) {
          const g = list[i];
          if (g && g.connected && g.buttons && g.buttons.length >= 12) return true;
        }
      }
    } catch (e) {}
    return false;
  }

  function syncOverlays() {
    if (!isMobile) return;
    ensureOverlays();
    suppressLegacyMobileOverlays();
    const vv = window.visualViewport;
    const iw = Math.round((vv && vv.width) || window.innerWidth || 0);
    const ih = Math.round((vv && vv.height) || window.innerHeight || 0);
    const port = ih > iw;
    S72.portrait = port;
    S72.padConnected = isPadConnected();

    if (port) {
      if (rotateEl) rotateEl.style.display = 'flex';
      if (padEl) padEl.style.display = 'none';
      if (typeof G !== 'undefined' && G.state === 'play' && !G.paused) G.paused = true;
    } else {
      if (rotateEl) rotateEl.style.display = 'none';
      if (padEl) padEl.style.display = S72.padConnected ? 'none' : 'flex';
    }
  }

  // Wrap resize() ONLY on mobile/tablet so desktop resize() is 100% untouched
  if (isMobile && typeof resize === 'function') {
    const _origResize = resize;
    resize = function () {
      try {
        const vv = window.visualViewport;
        const iw = Math.round((vv && vv.width) || window.innerWidth || 0);
        const ih = Math.round((vv && vv.height) || window.innerHeight || 0);
        if (iw < 2 || ih < 2) return _origResize.apply(this, arguments);

        const aspect = iw / ih;
        let cssW, cssH, wide = false;
        if (aspect >= 1.65 && aspect <= 2.45) {
          // Phone widescreen (iPhone 19.5:9, Android 20:9, 16:9): full-bleed edge-to-edge widescreen!
          cssW = iw;
          cssH = ih;
          wide = true;
        } else if (aspect >= 1.0) {
          // Tablet landscape (iPad 4:3 / 16:10): full-width crisp 16:9 widescreen, zero vertical stretch
          const s = Math.min(iw / W, ih / H);
          cssW = Math.floor(W * s);
          cssH = Math.floor(H * s);
          wide = true;
        } else {
          // Portrait (rotate overlay covers this)
          const s = Math.min(iw / W, ih / H);
          cssW = Math.floor(W * s);
          cssH = Math.floor(H * s);
        }

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const baseScale = Math.min(cssW / W, cssH / H);
        const bs = Math.min(2, Math.max(1, Math.round(baseScale * dpr)));
        if (screen.width !== W * bs || screen.height !== H * bs) {
          screen.width = W * bs;
          screen.height = H * bs;
        }
        SCALE = bs;
        screen.style.width = cssW + 'px';
        screen.style.height = cssH + 'px';
        S72.widescreen = wide;
        S72.fit = { iw, ih, cssW, cssH, bs, aspect: +aspect.toFixed(3) };
        syncOverlays();
        return;
      } catch (e) {
        S72.err.push('resize:' + e);
        return _origResize.apply(this, arguments);
      }
    };
  }

  // ---------- 3. Complete Web Gamepad Controller Enhancements (Mobile, Tablet & Desktop) ----------
  // Primitive-only state (zero per-frame allocations -> zero desktop FPS cost)
  let prevLB = false;
  let prevRB = false;
  let prevX = false;
  let prevConnected = false;

  function isRebound(btnIdx) {
    try {
      const binds = typeof PADCFG !== 'undefined' && PADCFG && PADCFG.binds;
      if (!binds) return false;
      for (const k in binds) {
        if (k !== 'text' && (binds[k] | 0) === btnIdx) return true;
      }
    } catch (e) {}
    return false;
  }

  function btnDown(gp, i) {
    if (!gp || !gp.buttons) return false;
    const b = gp.buttons[i];
    if (!b) return false;
    return typeof b === 'object' ? (!!b.pressed || b.value > 0.5) : b > 0.5;
  }

  if (typeof pollPad === 'function') {
    const _origPollPad = pollPad;
    pollPad = function (rdt) {
      const res = _origPollPad.apply(this, arguments);
      try {
        const conn = !!(typeof PAD !== 'undefined' && PAD.connected);
        if (conn !== prevConnected) {
          prevConnected = conn;
          S72.padConnected = conn;
          if (conn) {
            unlockAudio();
            requestFS();
            if (isMobile) syncOverlays();
          } else if (isMobile) {
            syncOverlays();
          }
        }
        if (!conn) {
          prevLB = false; prevRB = false; prevX = false;
          return res;
        }

        const list = navigator.getGamepads ? navigator.getGamepads() : null;
        const gp = list && PAD.idx >= 0 ? list[PAD.idx] : null;
        if (!gp) return res;

        const inPlay = typeof G !== 'undefined' && G.state === 'play' && !G.paused && !(window.OPT && OPT.open);
        if (!inPlay) {
          prevLB = btnDown(gp, 4);
          prevRB = btnDown(gp, 5);
          prevX = btnDown(gp, 2);
          return res;
        }

        // LB (L1, button 4): Shield / Block / Parry (alongside LT / L2) when not rebound
        const lb = btnDown(gp, 4);
        if (!isRebound(4)) {
          if (lb) {
            PAD.l2 = true;
            if (!prevLB && typeof KP !== 'undefined') KP.PadOff = true;
          }
        }
        prevLB = lb;

        // RB (R1, button 5): Shield Throw / Secondary / Special when not rebound
        const rb = btnDown(gp, 5);
        if (rb && !prevRB && !isRebound(5)) {
          let threw = false;
          try {
            if (window.M63 && typeof M63.throwNow === 'function' && typeof P !== 'undefined' && P.off === 'shield' && !P.m63out) {
              threw = !!M63.throwNow(1);
            }
          } catch (e) {}
          if (!threw && typeof KP !== 'undefined') KP.KeyR = true;
        }
        prevRB = rb;

        // X (Square, button 2): Primary Attack if no sidearm/grab active? Keep existing KeyR sidearm + grab-break,
        // and if player has no pistol/sidearm ready or taps X when pistol isn't usable, allow Primary Attack too.
        const bx = btnDown(gp, 2);
        if (bx && !prevX && !isRebound(2)) {
          // pad.js already maps button 2 -> KP.KeyR (sidearm). If player has no pistol ammo/unlock, trigger primary swing so X/Square never feels dead!
          try {
            if (typeof P !== 'undefined' && !(P.wpn && P.wpn.pistol) && typeof MBP !== 'undefined') {
              MBP[0] = true;
            }
          } catch (e) {}
        }
        prevX = bx;
      } catch (e) {
        if (S72.err.length < 20) S72.err.push('poll:' + e);
      }
      return res;
    };
  }

  // ---------- 4. Event Listeners (Connect, Disconnect, Orientation, Resize, Audio) ----------
  addEventListener('gamepadconnected', () => {
    try {
      S72.padConnected = true;
      unlockAudio();
      requestFS();
      if (isMobile) syncOverlays();
    } catch (e) {}
  });

  addEventListener('gamepaddisconnected', () => {
    try {
      S72.padConnected = isPadConnected();
      if (isMobile) syncOverlays();
    } catch (e) {}
  });

  if (isMobile) {
    const onOrient = () => {
      try {
        window.scrollTo(0, 0);
        if (typeof resize === 'function') resize();
        syncOverlays();
      } catch (e) {}
    };
    addEventListener('orientationchange', () => setTimeout(onOrient, 120));
    addEventListener('resize', onOrient);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', onOrient);
    addEventListener('touchend', () => { if (!S72.audioUnlocked) unlockAudio(); }, { passive: true });

    const boot = () => {
      try {
        ensureOverlays();
        if (typeof resize === 'function') resize();
        syncOverlays();
      } catch (e) { S72.err.push('boot:' + e); }
    };
    if (document.readyState === 'complete' || document.readyState === 'interactive') setTimeout(boot, 80);
    else addEventListener('DOMContentLoaded', () => setTimeout(boot, 80));
    addEventListener('load', () => setTimeout(boot, 160));
  }
})();
