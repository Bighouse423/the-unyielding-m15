// ===== fndP2: boss practice links (owner pt685u: "put me to the boss room on each stage with a good loadout and ill try it") =====
// Does NOTHING unless the URL has ?boss=N (1..10). Normal play is untouched: the first line below returns before any hook is installed.
// Link shape: index.html?stage=N&boss=N   (stage=N is the existing debug-run flag: skips title + Chapel and NEVER writes saved progress;
// if only ?boss=N is given the page adds &stage=N itself and reloads once).
// What it does: (1) the run-shaping fields of the in-memory SAVE (shards, unlocks, altar upgrades, loadout, bests) are reset to a fresh profile (the real tub_m39: save is never written),
// (2) a stage-by-stage loadout is taken (weapons by the 3/6/8 unlock tiers + relics + shield), (3) HP/mana full, (4) the player is put at the
// boss-door font (LEVEL.checkpoints[1], gate closed, boss asleep), (5) RETRY: the death screen's own "R  RETRY NOW" (and ENTER
// on the results screen, BACKSPACE, ABANDON RUN) reload the practice link: same boss, same loadout, fresh fight, nothing saved. Not god mode, not kit=all.
// Kill: ?fndP2=0.
(function () {
  const Q = new URLSearchParams(location.search), N = parseInt(Q.get('boss') || '0', 10);
  if (!(N >= 1 && N <= 10) || Q.get('fndP2') === '0') return;
  if (!(parseInt(Q.get('stage') || '0', 10) >= 1)) { Q.set('stage', String(N)); location.replace(location.pathname + '?' + Q.toString() + location.hash); return; }
  const M = window.FNDP2 = { on: true, n: N, err: [], log: [], ready: false, loadout: null };
  const fail = (w, e) => { if (M.err.length < 20) M.err.push(w + ': ' + (e && e.message || e)); };
  // ---- 1. isolate from the real save (in memory only; debug runs block every localStorage write) ----
  try { if (typeof SAVE === 'object' && SAVE && typeof defaultSave === 'function') { const d = defaultSave(); for (const k of ['shards', 'unl', 'upg', 'load', 'best', 'stats']) SAVE[k] = d[k]; M.log.push('save-isolated'); } } catch (e) { fail('save', e); }
  // ---- 2. loadouts ----
  // Weapon tiers follow the real unlocks: stages 1-2 base kit, 3+ rank 1 (Crimson longsword, Blood whip, crossbow) + the Starbreaker,
  // 6+ rank 2 (Purple Lightning longsword), 8+ rank 3 (Ruby longsword). Relics are what a decent run has picked up by then.
  const T = {
    1: [],
    2: ['ironheart', 'whetstone', 'rosary'],
    3: ['ironheart', 'whetstone', 'rosary', 'crimsonsword', 'bloodwhip', 'm63shield'],
    4: ['ironheart', 'ironheart', 'whetstone', 'rosary', 'bloodletter', 'crimsonsword', 'bloodwhip', 'crossbow', 'm63shield'],
    5: ['ironheart', 'ironheart', 'whetstone', 'whetstone', 'rosary', 'bloodletter', 'ironoath', 'martyrcup', 'crimsonsword', 'bloodwhip', 'crossbow', 'm63shield'],
    6: ['ironheart', 'ironheart', 'whetstone', 'whetstone', 'rosary', 'bloodletter', 'ironoath', 'martyrcup', 'wraithcloak', 'quicksilver', 'stormsword', 'bloodwhip', 'crossbow', 'm63shield'],
    7: ['ironheart', 'ironheart', 'ironheart', 'whetstone', 'whetstone', 'rosary', 'bloodletter', 'ironoath', 'martyrcup', 'wraithcloak', 'quicksilver', 'thornmail', 'dreadhorn', 'stormsword', 'bloodwhip', 'crossbow', 'm63shield'],
    8: ['ironheart', 'ironheart', 'ironheart', 'whetstone', 'whetstone', 'whetstone', 'rosary', 'bloodletter', 'ironoath', 'martyrcup', 'wraithcloak', 'quicksilver', 'thornmail', 'dreadhorn', 'm20seal', 'soulvessel', 'rubysword', 'bloodwhip', 'crossbow', 'm63shield'],
    9: ['ironheart', 'ironheart', 'ironheart', 'ironheart', 'whetstone', 'whetstone', 'whetstone', 'rosary', 'bloodletter', 'ironoath', 'martyrcup', 'wraithcloak', 'quicksilver', 'thornmail', 'dreadhorn', 'm20seal', 'soulvessel', 'quiver', 'halo', 'rubysword', 'bloodwhip', 'crossbow', 'm63shield'],
    10: ['ironheart', 'ironheart', 'ironheart', 'ironheart', 'whetstone', 'whetstone', 'whetstone', 'whetstone', 'rosary', 'bloodletter', 'ironoath', 'martyrcup', 'wraithcloak', 'quicksilver', 'thornmail', 'dreadhorn', 'm20seal', 'soulvessel', 'quiver', 'halo', 'rubysword', 'bloodwhip', 'crossbow', 'm63shield'],
  };
  M.table = T;
  const NAMES = { 1: 'THE VAMPIRE KNIGHT', 2: 'THE BROOD MOTHER', 3: 'THE OSSUARY COLOSSUS', 4: 'THE ALPHA WOLF', 5: 'THE MATRIARCH', 6: 'THE MINOTAUR', 7: 'THE WITCH', 8: 'CERBERAX', 9: 'THE UNDEAD KNIGHT', 10: 'THE LICH KING' };
  // ---- 3. apply once the debug run has built the stage ----
  function apply() {
    const names = [];
    for (const id of T[N]) {
      const u = UPG.find(x => x.id === id); if (!u) { fail('missing ' + id); continue; }
      try { u.take(); RUN.picks.push(u.id); names.push(u.name); } catch (e) { fail('take ' + id, e); }
    }
    try { if (T[N].includes('m63shield') && window.M63 && M63.give && !(P.mods && P.mods.m63sh)) M63.give(); } catch (e) { fail('shield', e); }
    P.off = 'shield'; P.swapTo = null; P.swapT = 0; P.pistol = false; P.sw = null; P.whip = null;
    P.hp = P.maxhp; P.mana = P.maxmana; RUN.shardsRun = 0;
    M.loadout = { names, maxhp: P.maxhp, maxmana: P.maxmana, wpn: Object.assign({}, P.wpn), shield: (P.mods && P.mods.m63sh) ? 'THE STARBREAKER' : 'WOODEN SHIELD' };
  }
  function place() {
    const g = LEVEL.doors && LEVEL.doors.gate, cp = LEVEL.checkpoints && LEVEL.checkpoints[1];
    if (!g || !cp) { fail('no gate/checkpoint'); return; }
    G.checkpoint = 1;
    GAME.tp(cp.x, cp.y, cp.ang, 0);
    for (const e of G.enemies) { if (!e.d.boss && e.alive && !e.m20boss && Math.hypot(e.x - cp.x, e.y - cp.y) < 7) { e.alive = false; e.hidden = true; } }   // nobody camping the door
    P.hp = P.maxhp; P.mana = P.maxmana; P.iframes = 1.5; G.toasts.length = 0;
    const b = G.boss; M.boss = NAMES[N] || (b && b.type) || '?';
  }
  let tries = 0;
  (function wait() {
    try {
      if (typeof G === 'undefined' || G.state !== 'play' || !window.RUN || !RUN.on || RUN.stage !== N || !window.DEBUGRUN || !LEVEL || !LEVEL.doors || !G.boss || typeof UPG === 'undefined') { if (++tries < 600) return void setTimeout(wait, 100); fail('never ready'); return; }
      apply(); place(); M.ready = true; M.lvl = LEVEL;
      const L = M.loadout; try { if (window.TIPS) { for (const k of ['enemy', 'secret', 'relic', 'altar', 'boss']) TIPS.seen[k] = 1; TIPS.q = []; TIPS.cur = null; } } catch (e) { }
      setTimeout(() => { try { G.toasts.length = 0; toast('BOSS PRACTICE ' + N + '/10', (M.boss || '') + ' - ' + L.shield + ', ' + L.maxhp + ' HP. Not saved. Die: R = retry', '#80ffb0', 5); } catch (e) { fail('toast', e); } }, 1200);
      // anything that would start a NEW run (R = 'RETRY NOW' on the death screen, ENTER on the results screen, ABANDON RUN, BACKSPACE) reloads the
      // practice link instead: the same boss, the same loadout, a fresh fight. (m64i does the same for kit=all.)
      for (const nm of ['newRun', 'newGame', 'enterHub']) { try { const f = window[nm]; if (typeof f !== 'function') continue; const w = function () { if (M.ready && !M.rl) { M.rl = 1; M.log.push('reload:' + nm); location.reload(); return; } return f.apply(this, arguments); }; for (const k of Object.keys(f)) w[k] = f[k]; window[nm] = w; } catch (e) { fail('wrap ' + nm, e); } }
      // R on the death screen retries at once (the game's own R handler only listens on the results screen)
      addEventListener('keydown', e => { try { if (e.code === 'KeyR' && !e.repeat && M.ready && !M.rl && ((G.state === 'dead' && G.deadT > 0.6) || (G.state === 'results' && RUN.resT > 0.4))) { M.rl = 1; M.log.push('reload:R'); location.reload(); } } catch (x) { fail('R', x); } }, true);
      // a fresh level (e.g. RESTART LEVEL) puts you back at the door
      setInterval(() => { try { if (M.ready && G.state === 'play' && LEVEL !== M.lvl && LEVEL.doors && LEVEL.doors.gate) { M.lvl = LEVEL; place(); M.log.push('replace'); } } catch (e) { fail('watch', e); } }, 500);
    } catch (e) { fail('wait', e); }
  })();
})();
