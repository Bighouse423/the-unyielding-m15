// M7B debug launch: index.html?stage=9&kit=beefy (m39d: kit=forge = beefy + Forge Hammer + Censer Flail equipped)  -> skips title + Chapel, drops a strong late-run Baron straight into that stage.
// m63n: kit=all = a NORMAL stage-1 start with every weapon, both shields and every unlock available (in memory only; &full=1 also adds the beefy relics + 250 HP). Keys: , . = sword  ; ' = whip  ` = ranged  / = shield (Starbreaker<>wooden)  \ = hide the panel.
// m64c: / cycles WOODEN > STARBREAKER > THORNWHEEL > VESPER ROSE > HOLLOW CROWN; kit=all starts holding the Hollow Crown (best). ?m64c=0 = m64a cycle.
//   Also fixes m64a's full-stack line (the 'if (FULL) for ...' loop had been pasted inside a comment, so kit=all never got the relic stack).
// Debug runs never write saved progress (shards, unlocks, best stage): every localStorage write except pad settings is ignored.
(function () {
  const Q = new URLSearchParams(location.search), KIT = Q.get('kit') || '';
  // M8a: stage=abyss (&depth=N) starts right after the Lich King, as if you picked DESCEND INTO THE ABYSS
  const ABY = (Q.get('stage') || '').toLowerCase() === 'abyss', DEPTH = Math.max(1, Math.min(20, parseInt(Q.get('depth') || '1', 10) || 1));
  const ST = ABY ? (typeof M7_LAST !== 'undefined' ? M7_LAST : 10) + DEPTH : parseInt(Q.get('stage') || '0', 10);
  if (!(ST >= 1) && !KIT) return;
  window.DEBUGRUN = { stage: Math.max(1, Math.min(30, ST || 1)), kit: KIT, abyss: ABY ? DEPTH : 0 };
  const _set = Storage.prototype.setItem, _rm = Storage.prototype.removeItem;
  Storage.prototype.setItem = function (k, v) { if (k === 'tu_pad') return _set.call(this, k, v); };
  Storage.prototype.removeItem = function () { };
  const KITS = {
    beefy: ['crossbow', 'rubysword', 'bloodwhip', 'saintsedge', 'whetstone', 'whetstone', 'ironheart', 'ironheart', 'ironheart', 'martyrcup', 'bloodletter',
      'quicksilver', 'soulvessel', 'rosary', 'silverbolts', 'repeater', 'thornmail', 'moonrose', 'soulsiphon', 'hellfang', 'lastrites'],
  };
  KITS.forge = KITS.beefy;
  KITS.shield = KITS.beefy;   // m63d: kit=shield = beefy picks + THE STARBREAKER equipped (owner t525u)   // m39d: kit=forge = beefy picks + the Forge Hammer (sword) + the Censer Flail (whip off-hand), equipped below
  function equipForge() {   // m39d: only for kit=forge. Equip, not just pick: sword = Forgefather's Hammer, off-hand = Censer Flail.
    try {
      for (const m of ['m20halberd', 'm20trident', 'm20spade', 'm20maul', 'm20forge', 'voidhal', 'm20censer', 'm20net']) P.mods[m] = 0;
      if (window.M20 && M20.takeExt && M20.takeExt.forgehammer) M20.takeExt.forgehammer(); else { P.wpn.sword = 'fire'; P.mods.m20forge = 1; }
      P.wpn.whip = 'fire'; P.mods.m20censer = 1;
      P.off = 'whip'; P.swapTo = null; P.swapT = 0; P.pistol = false; P.sw = null; P.whip = null;
      for (const id of ['m20forgehammer', 'm20censer']) if (!RUN.picks.includes(id)) RUN.picks.push(id);
    } catch (e) { }
  }
  function equipShield(n) {   // m63d: only for kit=shield. Waits for m63.js, then gives + equips the Starbreaker off-hand.
    try { if (!(window.M63 && M63.on && M63.give)) { if ((n || 0) < 100) setTimeout(() => equipShield((n || 0) + 1), 100); return; }
      M63.give(); P.off = 'shield'; P.swapTo = null; P.swapT = 0; P.pistol = false; P.sw = null; P.whip = null;
      if (!RUN.picks.includes('m63shield')) RUN.picks.push('m63shield'); } catch (e) { }
  }

  // ---- m63n: kit=all ----
  const ALLK = KIT === 'all';
  const AL = { grp: { sword: [], whip: [], ranged: [] }, cur: { sword: -1, whip: -1, ranged: -1 }, dl: { sword: null, whip: null, ranged: null }, el: null, err: [] };
  window.DEBUGALL = AL;
  function snapP() { const o = { mods: Object.assign({}, P.mods), wpn: Object.assign({}, P.wpn), p: {} }; for (const k in P) { if (k === 'mods' || k === 'wpn' || k === 'hp' || k === 'mana') continue; const v = P[k]; if (v === null || (typeof v !== 'object' && typeof v !== 'function')) o.p[k] = v; } return o; }
  function deltaP(a, b) { const d = { mods: {}, wpn: {}, p: {} }; for (const g of ['mods', 'wpn', 'p']) for (const k of new Set(Object.keys(a[g]).concat(Object.keys(b[g])))) if (a[g][k] !== b[g][k]) d[g][k] = [a[g][k], b[g][k]]; return d; }
  function applyD(d, i) { if (!d) return; for (const g of ['mods', 'wpn']) for (const k in d[g]) { const v = d[g][k][i]; if (v === undefined) delete P[g][k]; else P[g][k] = v; } for (const k in d.p) P[k] = d.p[k][i]; }
  function setupAll() {   // classify every weapon by what its take() changes, then revert (nothing is held yet)
    const keys = new Set();
    for (const u of UPG) {
      if (u.kind !== 'WEAPON' || u.id === 'm63shield' || u.slot === 'shield') continue;   // m64c: shields are cycled by /, not classified
      try {
        const pk = RUN.picks.slice(); const a = snapP(); u.take(); const b = snapP(); const d = deltaP(a, b); applyD(d, 0); RUN.picks = pk;
        let g = u.slot === 'sword' || u.slot === 'whip' ? u.slot : (d.wpn.sword ? 'sword' : d.wpn.whip ? 'whip' : d.wpn.ranged ? 'ranged' : '');
        if (!g && /whip|flail|censer/i.test(u.id + ' ' + u.name)) g = 'whip';
        if (!g) { g = 'sword'; AL.err.push('unclassified->sword:' + u.id); }
        AL.grp[g].push(u);
      } catch (e) { AL.err.push(u.id + ': ' + (e && e.message)); }
    }
    G.toasts.length = 0;
    for (const g of ['sword', 'whip', 'ranged']) AL.grp[g].sort((x, y) => ({ common: 0, rare: 1, epic: 2, legendary: 3 }[x.r] || 0) - ({ common: 0, rare: 1, epic: 2, legendary: 3 }[y.r] || 0));
    // unlock everything in memory (never written: Storage.setItem is blocked above)
    try {
      const S = SAVE; S.unl = S.unl || {}; S.m9 = S.m9 || {}; S.m9.m11arm = S.m9.m11arm || {};
      const mark = id => { if (id) S.unl[id] = 1; };
      for (const u of UPG) { mark(u.id); if (u.kind === 'WEAPON') S.m9.m11arm[u.id] = 1; }
      if (typeof ALTAR !== 'undefined' && ALTAR.items) for (const it of ALTAR.items) { if (it.up) continue; mark(it.id); mark(it.need); }
      if (typeof ITEMS !== 'undefined') for (const k of Object.keys(ITEMS)) mark(ITEMS[k] && ITEMS[k].id);
      if (window.M20 && M20.FITEMS) for (const k of Object.keys(M20.FITEMS)) mark(M20.FITEMS[k] && M20.FITEMS[k].id);
      S.unl.m63shield = 1;
    } catch (e) { AL.err.push('unlock: ' + (e && e.message)); }
    AL.top = !/[?&]top=0(&|$)/.test(location.search);
    giveSh(0);
    try { if (window.OPT && OPT.S) OPT.S.tips = false; } catch (e) { }   // m64a: no stage-1 TIP box over the equip toast (in memory only)
    addEventListener('keydown', allKey, true); panel(); AL.on = true;
    // m64a: start holding the TOP of every list (legendary/last = best): sword, whip, ranged + the Starbreaker in the off-hand
    if (!/[?&]top=0(&|$)/.test(location.search)) for (const g of ['sword', 'whip', 'ranged']) { AL.cur[g] = -1; try { equipG(g, -1); } catch (e) { AL.err.push('top ' + g + ': ' + (e && e.message)); } }
    G.toasts.length = 0; if (AL.top) { let n = 0; const iv = setInterval(() => { try { if (P.off !== 'shield' && !AL.touched) { P.off = 'shield'; P.swapTo = null; P.swapT = 0; } } catch (e) { } if (++n > 24 || AL.touched) clearInterval(iv); }, 250); addEventListener('keydown', ev => { if (ev.code === 'Digit1' || ev.code === 'Digit2' || ev.code === 'Tab') AL.touched = 1; }, true); }
    setInterval(() => { try { if (AL.el) { AL.el.style.opacity = document.getElementById('m21photo') ? '0' : '1'; panel(); } } catch (e) { } }, 250);   // [m64h] panel re-reads the live state
  }
  function giveSh(n) {   // m63.js loads after debug.js: wait for it, then hand over the Starbreaker (the off-hand stays on the whip, as in a normal start)
    try { if (!(window.M63 && M63.on && M63.give) || (!window.M64C && (n || 0) < 60)) { if ((n || 0) < 100) setTimeout(() => giveSh((n || 0) + 1), 100); else AL.err.push('M63 never loaded'); return; }
      const off = AL.top ? 'shield' : P.off; M63.give(); if (AL.top && EPI().length) { const best = EPI().includes('m64crown') ? 'm64crown' : EPI()[EPI().length - 1]; M63.give(best); AL.best = best; } P.off = off;   /* m64c: start holding the top mythic */ P.swapT = 0; P.swapTo = null; if (!RUN.picks.includes('m63shield')) RUN.picks.push('m63shield'); if (AL.el) panel(); } catch (e) { AL.err.push('give: ' + (e && e.message)); }
  }
  // m64c: shield cycle
  const EPI = () => (window.M64C && M64C.on && M64C.ids) ? M64C.ids() : [];
  const SHN = { wood: 'WOODEN SHIELD', star: 'THE STARBREAKER', m64thorn: 'THE THORNWHEEL', m64rose: 'THE VESPER ROSE', m64crown: 'THE HOLLOW CROWN' };
  const shCur = () => { const e = window.M64C && M64C.on && M64C.curId ? (EPI().find(id => P.mods && P.mods[id]) || null) : null; return e || (P.mods && P.mods.m63sh ? 'star' : 'wood'); };
  function setSh(id) { if (window.M64C && M64C.clear) M64C.clear(); if (id === 'wood') { P.mods.m63sh = 0; P.m63out = false; if (M63.S) M63.S.T = null; } else if (id === 'star') M63.give(); else M63.give(id); P.off = 'shield'; P.swapTo = null; P.swapT = 0; }
  AL.shCur = shCur; AL.setSh = setSh;
  function nameOf(g) { const i = AL.cur[g]; return i < 0 ? (g === 'sword' ? "DRAGOMIR'S LONGSWORD" : g === 'whip' ? 'BASE WHIP' : 'HOLY SIDEARM') : AL.grp[g][i].name; }
  function panel() {
    if (!AL.el) { const d = document.createElement('div'); d.style.cssText = 'display:none;position:fixed;right:6px;top:34%;z-index:99999;pointer-events:none;font:10px/1.3 monospace;color:#cfe;background:rgba(0,0,0,.5);padding:3px 5px;border:1px solid #4a8;white-space:pre;max-width:34vw;overflow:hidden'; document.body.appendChild(d); AL.el = d; }
    const NEW = !/[?&]m64h(kit)?=0(&|$)/.test(location.search);   // [m64h] PT#6: overlay reads the live equipped state + the right keys (?m64hkit=0 = old text)
    if (NEW) {
      const ct = g => { const L = AL.grp[g], i = AL.cur[g]; return i < 0 ? '1/' + (L.length + 1) : (i + 2) + '/' + (L.length + 1); };
      const live = g => { try { const w = P.wpn && P.wpn[g]; return AL.exp && AL.exp[g] !== undefined && w !== AL.exp[g] ? '  [changed in play: ' + w + ']' : ''; } catch (e) { return ''; } };
      const offN = P.off === 'shield' ? 'SHIELD' : P.off === 'whip' ? 'WHIP' : String(P.off || '').toUpperCase();
      const t = 'KIT=ALL (not saved)   \\ show/hide panel\n, .  SWORD  ' + ct('sword') + ': ' + nameOf('sword') + live('sword') + '\n; \'  WHIP   ' + ct('whip') + ': ' + nameOf('whip') + live('whip') + '\n`     RANGED ' + ct('ranged') + ': ' + nameOf('ranged') + live('ranged') + '\n/     SHIELD ' + (['wood', 'star'].concat(EPI()).indexOf(shCur()) + 1) + '/' + (2 + EPI().length) + ': ' + (SHN[shCur()] || shCur()) + '\nOFF-HAND NOW: ' + offN + '   (1 whip, 2 shield, Tab swap)';
      if (AL.el.textContent !== t) AL.el.textContent = t; return;
    }
    AL.el.textContent = 'KIT=ALL (not saved)  \\ shows/hides panel\n, .  SWORD : ' + nameOf('sword') + '\n; \'  WHIP  : ' + nameOf('whip') + '\n`     RANGED: ' + nameOf('ranged') + '\n/     SHIELD: ' + (SHN[shCur()] || shCur()) + '   (1 whip / 2 shield / Tab)';
  }
  function equipG(g, dir) {
    const L = AL.grp[g]; if (!L.length) return; applyD(AL.dl[g], 0); if (AL.dl[g] && AL.dl[g].pk) RUN.picks = RUN.picks.filter(x => !AL.dl[g].pk.includes(x)); AL.dl[g] = null;
    let i = AL.cur[g] + dir; if (i < -1) i = L.length - 1; if (i >= L.length) i = -1; AL.cur[g] = i;
    if (i >= 0) { const pk0 = RUN.picks.slice(), a = snapP(); try { L[i].take(); } catch (e) { AL.err.push('take ' + L[i].id + ': ' + (e && e.message)); } AL.dl[g] = deltaP(a, snapP()); AL.dl[g].pk = RUN.picks.filter(x => !pk0.includes(x)); }
    P.sw = null; P.whip = null; if (g === 'ranged') P.pistol = false;
    (AL.exp = AL.exp || {})[g] = P.wpn && P.wpn[g];   // [m64h]
    G.toasts.length = 0; toast(g.toUpperCase(), nameOf(g), '#80ffb0', 2); panel();
  }
  function allKey(e) {
    if (e.repeat || typeof G === 'undefined' || G.state !== 'play') return;
    if (document.getElementById('m21photo')) return;   // m64a: the first key only dismisses the notice
    const c = e.code;
    if (c === 'Comma') equipG('sword', -1); else if (c === 'Period') equipG('sword', 1);
    else if (c === 'Semicolon') equipG('whip', -1); else if (c === 'Quote') equipG('whip', 1);
    else if (c === 'Backquote') equipG('ranged', 1);
    else if (c === 'Slash') { try { const L = ['wood', 'star'].concat(EPI()), i = L.indexOf(shCur()); setSh(L[(i + 1) % L.length]); G.toasts.length = 0; toast('SHIELD', SHN[shCur()] || shCur(), shCur().startsWith('m64') ? '#ff6070' : '#80c8ff', 2); panel(); } catch (x) { AL.err.push('shield: ' + (x && x.message)); } }
    else if (c === 'Backslash') AL.el.style.display = AL.el.style.display === 'none' ? '' : 'none';
    else return;
    e.preventDefault();
  }
  function go() {
    if (typeof G === 'undefined' || G.state !== 'title') { setTimeout(go, 100); return; }
    try { SFX.init(); } catch (e) { }
    newRun();
    for (const id of (KITS[KIT] || [])) { const u = UPG.find(x => x.id === id); if (u) { u.take(); RUN.picks.push(u.id); } }
    const FULL = ALLK && Q.get('full') !== '0';   // m64a: full upgrade stack by default (?full=0 opts out)
    if (FULL) for (const id of KITS.beefy.filter(q => !['crossbow', 'rubysword', 'bloodwhip'].includes(q))) { const u = UPG.find(x => x.id === id); if (u) { u.take(); RUN.picks.push(u.id); } }
    if (FULL) P.maxhp = Math.max(P.maxhp, 250);
    if (KIT === 'beefy' || KIT === 'shield') { P.maxhp = Math.max(P.maxhp, 250); P.off = 'shield'; }
    if (KIT === 'forge') P.maxhp = Math.max(P.maxhp, 250);
    const n = window.DEBUGRUN.stage;
    if (n > 10) { RUN.won = true; RUN.winScreen = false; RUN.retired = false; }
    if (n > 1) { RUN.stage = n - 1; nextStage(); }
    if (KIT === 'forge') { equipForge(); setTimeout(equipForge, 600); }
    if (KIT === 'shield') { equipShield(); setTimeout(equipShield, 600); }
    if (ALLK) setupAll();
    RUN.shardsRun = 0; P.hp = P.maxhp; P.mana = P.maxmana; G.toasts.length = 0;
    if (ABY) { try { SFX.ev('abyss_descend', 1, ['ghost', 'heavy']); } catch (e) { } }
    toast('DEBUG RUN', (ABY ? 'Abyss depth ' + DEPTH : 'Stage ' + n) + (KIT ? '  -  kit: ' + KIT.toUpperCase() : '') + (ALLK ? '  -  keys: , . sword  ; \' whip  / shield  ` ranged' : '') + '  -  progress is NOT saved', '#80ffb0', 4);
    // a click anywhere unlocks audio (browsers need a gesture)
    addEventListener('pointerdown', () => { try { SFX.init(); if (SFX.ctx && SFX.ctx.resume) SFX.ctx.resume(); } catch (e) { } }, { once: true });
  }
  go();
})();
