// M7B debug launch: index.html?stage=9&kit=beefy (m39d: kit=forge = beefy + Forge Hammer + Censer Flail equipped)  -> skips title + Chapel, drops a strong late-run Baron straight into that stage.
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
  function go() {
    if (typeof G === 'undefined' || G.state !== 'title') { setTimeout(go, 100); return; }
    try { SFX.init(); } catch (e) { }
    newRun();
    for (const id of (KITS[KIT] || [])) { const u = UPG.find(x => x.id === id); if (u) { u.take(); RUN.picks.push(u.id); } }
    if (KIT === 'beefy' || KIT === 'shield') { P.maxhp = Math.max(P.maxhp, 250); P.off = 'shield'; }
    if (KIT === 'forge') P.maxhp = Math.max(P.maxhp, 250);
    const n = window.DEBUGRUN.stage;
    if (n > 10) { RUN.won = true; RUN.winScreen = false; RUN.retired = false; }
    if (n > 1) { RUN.stage = n - 1; nextStage(); }
    if (KIT === 'forge') { equipForge(); setTimeout(equipForge, 600); }
    if (KIT === 'shield') { equipShield(); setTimeout(equipShield, 600); }
    RUN.shardsRun = 0; P.hp = P.maxhp; P.mana = P.maxmana; G.toasts.length = 0;
    if (ABY) { try { SFX.ev('abyss_descend', 1, ['ghost', 'heavy']); } catch (e) { } }
    toast('DEBUG RUN', (ABY ? 'Abyss depth ' + DEPTH : 'Stage ' + n) + (KIT ? '  -  kit: ' + KIT.toUpperCase() : '') + '  -  progress is NOT saved', '#80ffb0', 4);
    // a click anywhere unlocks audio (browsers need a gesture)
    addEventListener('pointerdown', () => { try { SFX.init(); if (SFX.ctx && SFX.ctx.resume) SFX.ctx.resume(); } catch (e) { } }, { once: true });
  }
  go();
})();
