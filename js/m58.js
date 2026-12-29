// ===== m58: ENDING + CREDITS (owner OK t476u). Nothing here changes combat, unlocks, prices or saves (only the existing endSeen flag is used).
//   ?m58=0         -> everything off (m57 exactly: victory screen + first-clear epilogue as before)
//   ?m58ending=0   -> no victory sequence / credits roll after the Lich King (old flow)
//   ?m58credits=0  -> title / Codex CREDITS show the old page
// After the Lich King falls: a short victory sequence (pale moon over the Reliquary, "THE LICH KING IS DESTROYED", Kael's last words), then the
// epilogue panels (first clear only, as before), then a scrolling credits roll, then the usual VICTORY screen (DESCEND INTO THE
// ABYSS / RETURN TO THE CHAPEL; RETURN -> results -> ESC -> title). The win, time and shards are saved by the old code before any
// of this starts. ENTER / SPACE / click: faster, ESC: skip. Title menu CREDITS (and the Codex CREDITS tab, ENTER) roll the same credits.
// Every name below is from the project's own license audit (reports/license-audit); unknowns are shown as [TO ADD] / [TO CONFIRM].
(function () {
  const Q = location.search, z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('m58');
  const M = window.M58 = { on: !off, k: { ending: !off && !z('m58ending'), credits: !off && !z('m58credits') }, n: { vic: 0, roll: 0, rollDone: 0, skip: 0 }, err: [], hooks: {} };
  const fail = (t, e) => { if (M.err.length < 20) M.err.push(t + ': ' + (e && e.message || e)); };
  if (off) return;

  const GOLD = '#ffd848', HEAD = '#c8a0ff', NAME = '#ffffff', NOTE = '#a090b0', TBD = '#ff9a40';
  // [text, colour, scale, gapAfter]
  function credits() {
    const L = [];
    const h = s => L.push([s, HEAD, 1, 2]), n = (s, c) => L.push([s, c || NAME, 1, 0]), gap = k => L.push(['', NAME, 1, k || 10]);
    L.push(['THE UNYIELDING', '#ff4060', 3, 6]); n('A BIGHOUSE ENTERTAINMENT GAME', GOLD); gap(18);
    h('CREATED BY'); n('DANIEL CASAGRANDE', GOLD); gap();
    h('GAME DESIGN AND DIRECTION'); n('DANIEL CASAGRANDE'); gap();
    h('MUSIC'); n('ORIGINAL SONGS BY DANIEL CASAGRANDE ("BIGHOUSE")'); n('MADE WITH SUNO', NOTE); gap(4);
    for (const s of ['THE UNYIELDING', 'BIGHOUSE THEME', 'SHADOW BLADES', 'ECHOES OF BATTLE', 'ECHOES OF BATTLE II', 'SHADOWED DEPTHS', 'GAME OVER, FRIEND']) n(s, '#e8d8ff');
    gap();
    if (!/[?&]m60=0(&|$)/.test(location.search)) { h('DEVELOPMENT ASSISTANT'); n('NEWHOMESLICE (GROK BOT)'); gap(); } // m60 (t497u)
    h('SOUND EFFECTS'); n('MADE WITH ELEVENLABS'); n('ADDITIONAL SOUNDS SYNTHESIZED IN-ENGINE', NOTE); gap();
    h('ART'); n('CHARACTER, ENEMY, WEAPON AND STORY ART'); n('CREATED WITH GROK', NOTE); n('ADDITIONAL ART CREDITS: [TO CONFIRM]', TBD); gap(4);
    n('WALLS, FLOORS, SKIES AND EFFECTS: PROCEDURAL', NOTE); gap();
    h('FONTS'); n('PRESS START 2P BY CODEMAN38'); n('PIRATA ONE BY RODRIGO FUENZALIDA'); n('SIL OPEN FONT LICENSE 1.1', NOTE); gap();
    h('DESKTOP BUILD'); n('ELECTRON AND STEAMWORKS.JS (MIT LICENSE)'); gap();
    h('PLAYTESTERS'); n('[TO ADD]', TBD); gap();
    h('SPECIAL THANKS'); n('[TO ADD]', TBD); gap(18);
    L.push(['THE FALLEN', GOLD, 2, 6]);
    try { for (const [a, b] of (typeof M7_FALLEN !== 'undefined' ? M7_FALLEN : [])) { n(a); n(b, '#a080c0'); gap(3); } } catch (e) { }
    gap(22);
    L.push(['THANK YOU FOR PLAYING', '#a0ffb0', 2, 8]); n('The Unyielding does not rest.', '#c890ff');
    return L;
  }
  M.credits = credits;
  const lineH = l => (l[2] === 3 ? 26 : l[2] === 2 ? 18 : 11) + l[3];
  let CR = null, CRH = 0;
  const ensure = () => { if (!CR) { CR = credits(); CRH = CR.reduce((a, l) => a + lineH(l), 0); } };

  // ---------- modal kinds on the m9 overlay ----------
  const UI = () => M9.ui;
  function openRoll(from, then) {
    ensure(); const u = UI(); u.kind = 'm58roll'; u.t = 0; u.y = 0; u.then = then || null; u.m58from = from;
    OPT.open = true; OPT.page = 'm9'; OPT.from = from === 'win' ? (OPT.from || 'm9') : (from || 'title'); OPT.anim = 1; releaseAll && releaseAll();
    if (document.exitPointerLock) try { document.exitPointerLock(); } catch (e) { }
    M.n.roll++;
  }
  M.openRoll = openRoll;
  function openVic(then) {
    const u = UI(); u.kind = 'm58vic'; u.t = 0; u.then = then || null;
    OPT.open = true; OPT.page = 'm9'; OPT.from = OPT.from || 'm9'; OPT.anim = 1; releaseAll && releaseAll(); M.n.vic++;
  }
  M.openVic = openVic;
  const ok = () => KP.Enter || KP.Space || KP.PadOK || KP.PadStart || MBP[0];
  const back = () => KP.Escape || KP.PadBack || KP.Backspace;
  function rollInput(rdt) {
    const u = UI(); u.t += rdt; const fast = ok() || (KP.ArrowDown) ? 1 : 0;
    if (fast) u.fastT = 0.25; u.fastT = Math.max(0, (u.fastT || 0) - rdt);
    u.y += rdt * (u.fastT > 0 ? 110 : 24);
    if (back() && u.t > 0.25) { M.n.skip++; M9.closeUI(); return; }
    if (u.y > CRH + H * 0.5 + 40) { M.n.rollDone++; M9.closeUI(); }
  }
  function rollDraw(ctx) {
    const u = UI(); ensure();
    ctx.fillStyle = '#07000d'; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 40; i++) { const sx = (i * 97.3) % W, sp = 6 + (i * 13) % 14, y = (u.t * sp + i * 37) % (H + 10) - 5; ctx.fillStyle = i % 3 ? 'rgba(255,210,90,0.35)' : 'rgba(170,120,255,0.3)'; ctx.fillRect(Math.round(sx + Math.sin(u.t * 0.7 + i) * 4), Math.round(H - y), 1, 1); }
    const clip60 = !/[?&](m60|m60roll)=0(&|$)/.test(location.search); // m60: roll clipped between a top band and a solid footer band
    if (clip60) { ctx.save(); ctx.beginPath(); ctx.rect(0, 22, W, H - 22 - 30); ctx.clip(); }
    let y = H + 6 - u.y;
    for (const l of CR) { const hh = lineH(l); if (l[0] && y > -30 && y < H + 4) { const sc = l[2]; text(ctx, l[0], W / 2 + (sc > 1 ? 1 : 0), y + (sc > 1 ? 1 : 0), '#2a0a3a', 'center', sc); text(ctx, l[0], W / 2, y, l[1], 'center', sc); } y += hh; }
    const g = ctx.createLinearGradient(0, 0, 0, 34); g.addColorStop(0, 'rgba(7,0,13,1)'); g.addColorStop(1, 'rgba(7,0,13,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 34);
    const g2 = ctx.createLinearGradient(0, H - 30, 0, H); g2.addColorStop(0, 'rgba(7,0,13,0)'); g2.addColorStop(1, 'rgba(7,0,13,1)'); ctx.fillStyle = g2; ctx.fillRect(0, H - 30, W, 30);
    if (clip60) { ctx.restore(); ctx.fillStyle = '#07000d'; ctx.fillRect(0, H - 26, W, 26); ctx.fillStyle = 'rgba(170,120,255,0.25)'; ctx.fillRect(W / 2 - 150, H - 27, 300, 1); }
    if (u.t > 1) text(ctx, G.inputMode === 'pad' ? 'HOLD CROSS: FASTER   CIRCLE: SKIP' : 'HOLD ENTER: FASTER   ESC: SKIP', W / 2, H - 11, '#6a5a80', 'center');
  }
  const VT = 6.2;
  function vicInput(rdt) {
    const u = UI(); u.t += rdt;
    if ((back() || ok()) && u.t > 1.2) u.t = Math.max(u.t, VT);
    if (u.t >= VT) M9.closeUI();
  }
  function vicDraw(ctx) {
    const u = UI(), T = u.t, k = Math.min(1, T / 1.6);
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, `rgb(${16 + 40 * k | 0},${0 + 14 * k | 0},${26 + 30 * k | 0})`); g.addColorStop(0.62, `rgb(${70 + 150 * k | 0},${20 + 110 * k | 0},${60 + 30 * k | 0})`); g.addColorStop(1, `rgb(${120 + 135 * k | 0},${60 + 150 * k | 0},${50 + 60 * k | 0})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const sunY = H * 0.84 - 22 * k; ctx.fillStyle = `rgba(255,240,170,${0.9 * k})`; ctx.beginPath(); ctx.arc(W / 2, sunY, 30, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.translate(W / 2, sunY); for (let i = 0; i < 14; i++) { ctx.rotate(Math.PI * 2 / 14); ctx.fillStyle = `rgba(255,236,170,${0.10 * k})`; ctx.fillRect(-2, -300, 4, 270); } ctx.restore();
    ctx.fillStyle = '#12040e'; ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(0, H - 46); ctx.lineTo(70, H - 52); ctx.lineTo(96, H - 92); ctx.lineTo(110, H - 120); ctx.lineTo(124, H - 92); ctx.lineTo(150, H - 58); ctx.lineTo(300, H - 50); ctx.lineTo(330, H - 100); ctx.lineTo(344, H - 136); ctx.lineTo(358, H - 100); ctx.lineTo(384, H - 56); ctx.lineTo(W, H - 48); ctx.lineTo(W, H); ctx.fill();
    for (let i = 0; i < 50; i++) { const sx = (i * 61.7) % W, y = (T * (8 + i % 9) + i * 29) % H; ctx.fillStyle = `rgba(255,220,120,${0.5 * k})`; ctx.fillRect(Math.round(sx), Math.round(H - y), 1, 1); }
    const fa = (a, b) => Math.max(0, Math.min(1, (T - a) / 0.6)) * Math.max(0, Math.min(1, (b - T) / 0.5));
    let a = fa(0.6, VT); if (a > 0) { ctx.globalAlpha = a; text(ctx, 'THE LICH KING IS DESTROYED', W / 2 + 1, 41, '#3a0a20', 'center', 2); text(ctx, 'THE LICH KING IS DESTROYED', W / 2, 40, '#ffe080', 'center', 2); }
    a = fa(1.8, VT); if (a > 0) { ctx.globalAlpha = a; text(ctx, 'The crown hits the floor. The throne is empty.', W / 2, 74, '#fff0d0', 'center'); }
    a = fa(2.9, VT); if (a > 0) { ctx.globalAlpha = a; text(ctx, '"You were mine, Dragomir," says the dust.', W / 2, 96, '#e8d0ff', 'center'); text(ctx, '"I was nobody\'s. Not even death\'s."', W / 2, 108, '#ffffff', 'center'); }
    a = fa(4.1, VT); if (a > 0) { ctx.globalAlpha = a; text(ctx, 'For the first time in four hundred years,', W / 2, 132, '#ffe8b0', 'center'); text(ctx, 'the moon is only the moon.', W / 2, 144, '#ffe8b0', 'center'); }
    ctx.globalAlpha = 1;
    if (T > VT - 0.6) { ctx.fillStyle = `rgba(7,0,13,${Math.min(1, (T - (VT - 0.6)) / 0.6)})`; ctx.fillRect(0, 0, W, H); }
  }
  // codex CREDITS tab: real credits summary + ENTER rolls the full credits
  M.codexCredits = function (ctx, CY, PY, PH) {
    let y = CY + 2; const C = (s, c, sc = 1) => { text(ctx, s, W / 2, y, c, 'center', sc); y += sc === 2 ? 20 : 11; };
    C('THE UNYIELDING', '#ff4060', 2); C('A BIGHOUSE ENTERTAINMENT GAME', GOLD); y += 4;
    C('CREATED BY  DANIEL CASAGRANDE', NAME); C('MUSIC  DANIEL CASAGRANDE, MADE WITH SUNO', NAME); C('SOUND EFFECTS  MADE WITH ELEVENLABS', NAME); C('ART  CREATED WITH GROK', NAME); y += 6;
    if ((G.t * 2 | 0) % 2 === 0) C(G.inputMode === 'pad' ? 'CROSS: ROLL THE FULL CREDITS' : 'ENTER: ROLL THE FULL CREDITS', '#a0ffb0');
  };
  function hookUI() {
    if (!window.M9 || !M9.ui || typeof M9.codexDraw !== 'function' || typeof M9.codexInput !== 'function' || typeof OPT === 'undefined') return false;
    if (M9.codexDraw._m58) return true;
    const _d = M9.codexDraw, _i = M9.codexInput, _o = M9.openCodex;
    M9.codexDraw = function (ctx) { const k = M9.ui.kind; try { if (k === 'm58roll') return rollDraw(ctx); if (k === 'm58vic') return vicDraw(ctx); } catch (e) { fail('draw', e); M9.closeUI(); return; } return _d.apply(this, arguments); };
    M9.codexInput = function (rdt) {
      const u = M9.ui, k = u.kind;
      try { if (k === 'm58roll') return rollInput(rdt); if (k === 'm58vic') return vicInput(rdt); } catch (e) { fail('input', e); M9.closeUI(); return; }
      if (k === 'codex' && M.k.credits && M9.TABS && M9.TABS[u.tab] === 'CREDITS' && u.t > 0.2 && (KP.Enter || KP.Space || KP.PadOK)) { const from = OPT.from, tab = u.tab; openRoll(from, () => M9.openCodex(tab, from)); return; }
      return _i.apply(this, arguments);
    };
    M9.openCodex = function (tab, from) { if (M.k.credits && tab === 'CREDITS' && from === 'title' && !M.codexTab) { SFX.init && SFX.init(); return openRoll('title', null); } return _o.apply(this, arguments); };
    M9.codexDraw._m58 = 1; return true;
  }
  function hookWin() {
    if (!M.k.ending) return true;
    if (typeof startWin !== 'function') return false; if (startWin._m58) return true;
    const _w = startWin;
    startWin = function () {
      const S = window.M9 && SAVE && SAVE.m9, first = !!(S && !S.endSeen), scenes = !(navigator.webdriver && !/[?&]scenes=1/.test(location.search));
      if (S && first) S.endSeen = true;        // keep m9 from opening the epilogue over the victory sequence; it plays after it (below)
      const r = _w.apply(this, arguments);
      try {
        if (S && first) S.endSeen = false;      // the epilogue scene sets (and writes) it when it closes, exactly as before
        const roll = () => openRoll('win', null);
        openVic(() => { if (first && scenes) M9.openScene('ending', roll); else roll(); });
      } catch (e) { fail('win', e); }
      return r;
    };
    for (const k of Object.keys(_w)) try { startWin[k] = _w[k]; } catch (e) { } startWin._m58 = 1; return true;
  }
  const todo = [['ui', hookUI], ['win', hookWin]];
  const tick = () => { for (const [k, f] of todo) if (!M.hooks[k]) try { if (f()) M.hooks[k] = 1; } catch (e) { fail('hook-' + k, e); } };
  tick(); let tries = 0; const iv = setInterval(() => { tick(); if (++tries > 80 || todo.every(([k]) => M.hooks[k])) clearInterval(iv); }, 80);
})();
