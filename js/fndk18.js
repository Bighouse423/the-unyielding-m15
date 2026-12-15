// ===== fndK18 (fndS19 round, owner t724u "go as is"): secret keepsakes. Text and perks are the owner-approved list in reports/fndS18/KEEPSAKES.md, verbatim.
//   ?fndK18=0 off (also ?fndS19=0 = the fndS18a build exactly)
// The FIRST secret found on each stage gives that stage's keepsake: a lore page in the existing journal (M9.giveLore: the same LORE toast + Chapel lectern page) and a small perk for the rest of THAT RUN.
// Secrets are found exactly as before: nothing here touches secret placement, detection, cues or markers; it only reacts after s.found is set.
(function () {
  'use strict';
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndK18') || z('fndS19');
  const M = window.FNDK18 = { v: 'fndK18a', on: !off, n: {}, err: [] };
  const KEEP = [
 {
  "s": 1,
  "name": "A Cracked Rosary",
  "line": "Forty beads. Someone wore the cord through praying for the same thing. It did not come.",
  "perk": "+5 max HP"
 },
 {
  "s": 2,
  "name": "The Mason's Chisel",
  "line": "Worn down to a stub. He walled up the treasure, then they walled up him. He left his tool for whoever came after.",
  "perk": "Sword hits on cracked walls also restore 2 MP"
 },
 {
  "s": 3,
  "name": "A Drowned Bell-Clapper",
  "line": "It rang under the water for a year before it stopped. The town listened the whole time.",
  "perk": "+3% sword damage"
 },
 {
  "s": 4,
  "name": "The Rampart Guard's Whistle",
  "line": "One note, for when the walls were breached. Nobody blew it. Nobody was left.",
  "perk": "Dodge cooldown -5%"
 },
 {
  "s": 5,
  "name": "A Bloodied Wedding Ring",
  "line": "Too small for any finger here. She kept it on a string until the string rotted.",
  "perk": "Healing vials restore 5% more"
 },
 {
  "s": 6,
  "name": "The Gladiator's Tooth",
  "line": "Knocked out in the first bout, kept for luck. He fought forty more. The luck was his, not the tooth's.",
  "perk": "Finishers restore 3 HP"
 },
 {
  "s": 7,
  "name": "A Witch's Pressed Flower",
  "line": "Picked the spring before the pyre. It kept its colour longer than she did.",
  "perk": "+5 max MP"
 },
 {
  "s": 8,
  "name": "The Hound-Master's Collar Tag",
  "line": "No name on it. Just a number, and teeth marks where a dog chewed it out of love.",
  "perk": "+3% move speed"
 },
 {
  "s": 9,
  "name": "A Knight's Broken Spur",
  "line": "He rode out to meet the Lich and came back on foot. The spur stayed in the mud. So did his vow.",
  "perk": "Parry window +0.02 s"
 },
 {
  "s": 10,
  "name": "A Ferryman's Coin",
  "line": "Pressed into a dead hand for the ferryman. The ferryman never came. Pay your own way, Baron.",
  "perk": "+10% shards from kills"
 }
];
  M.keep = KEEP; M.st = () => ({ on: M.on, n: Object.assign({}, M.n), err: M.err.slice(), run: window.RUN && RUN.k18 ? JSON.parse(JSON.stringify(RUN.k18)) : null });
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + String(e && e.message || e)); };
  const has = s => !!(window.RUN && RUN.k18 && RUN.k18.got && RUN.k18.got[s]);
  const lid = s => 'k18_' + s;
  const reg = () => { if (!window.M9 || !M9.LORE) return false; for (const k of KEEP) { if (!M9.LORE.some(q => q[0] === lid(k.s))) M9.LORE.push([lid(k.s), k.name.toUpperCase(), k.line]); } return true; };
  const ensure = () => { if (!RUN.k18) RUN.k18 = { got: {}, frac: 0 }; };
  const PERK = {
    1() { P.maxhp += 5; P.hp = Math.min(P.maxhp, P.hp + 5); },
    3() { P.mods.sword *= 1.03; },
    7() { P.maxmana += 5; P.mana = Math.min(P.maxmana, (P.mana || 0) + 5); },
    8() { P.mods.spd *= 1.03; },
    // 2 (cracked-wall MP), 4 (dodge cd), 5 (vials), 6 (finisher HP), 9 (parry window), 10 (kill shards) are checked live by the hooks below
  };
  const award = s => {
    ensure(); if (RUN.k18.got[s]) return; RUN.k18.got[s] = 1;
    const k = KEEP.find(q => q.s === s); if (!k) return;
    try { reg(); M9.giveLore(lid(s)); } catch (e) { fail('lore', e); }
    try { if (PERK[s]) PERK[s](); } catch (e) { fail('perk', e); }
    cnt('award' + s);
  };
  M.award = award;
  let nP = 0;
  const hook = () => {
    if (typeof killEnemy !== 'function' || typeof G === 'undefined' || typeof P === 'undefined' || typeof newRun !== 'function' || !reg()) { if (++nP < 300) setTimeout(hook, 200); return; }
    // run scope: a new run clears the keepsakes (the stat perks live in P and are reset by newRunPlayer / newGame)
    const _nr = newRun; newRun = function () { RUN.k18 = { got: {}, frac: 0 }; return _nr.apply(this, arguments); };
    for (const k of Object.keys(_nr)) try { newRun[k] = _nr[k]; } catch (e) { }
    // detect the first found secret of the stage (after s.found is already set by the game)
    setInterval(() => {
      try {
        if (typeof LEVEL === 'undefined' || !LEVEL.secrets || !window.RUN || !RUN.on || RUN.hub || G.state !== 'play') return;
        const st = RUN.stage | 0; if (st < 1 || st > 10) return;
        ensure(); if (RUN.k18.got[st]) return;
        if (LEVEL.secrets.some(s => s.found)) award(st);
      } catch (e) { fail('poll', e); }
    }, 150);
    // 2: sword hits on cracked walls restore 2 MP
    if (typeof hitCracked === 'function') {
      const _hc = hitCracked;
      hitCracked = function () { const r = _hc.apply(this, arguments); try { if (r && has(2)) { P.mana = Math.min(P.maxmana, (P.mana || 0) + 2); cnt('crack'); } } catch (e) { fail('crack', e); } return r; };
      for (const k of Object.keys(_hc)) try { hitCracked[k] = _hc[k]; } catch (e) { }
    }
    // 4: dodge cooldown -5% (applied once per roll, right after the roll sets it)
    let lastRolls = -1;
    setInterval(() => {
      try { if (has(4) && G.state === 'play' && P.rolls !== lastRolls && P.dodgeT > 0 && P.dodgeAge < 0.15) { lastRolls = P.rolls; P.dodgeCD *= 0.95; cnt('dodge'); } } catch (e) { fail('dodge', e); }
    }, 30);
    // 5: healing vials restore 5% more
    if (typeof PICK !== 'undefined' && PICK.vial && typeof PICK.vial.f === 'function') {
      const _vf = PICK.vial.f;
      PICK.vial.f = function (p) { const h0 = P.hp, r = _vf.apply(this, arguments); try { if (r && has(5) && P.hp > h0) { P.hp = Math.min(P.maxhp, P.hp + 1.25); cnt('vial'); } } catch (e) { fail('vial', e); } return r; };
    }
    // 6 finisher HP, 10 kill shards
    let inKill = 0;
    const _k = killEnemy;
    killEnemy = function (e, o) {
      let r; inKill++;
      try { r = _k.apply(this, arguments); } finally { inKill--; }
      try { if (o && o.finisher && has(6) && e && !(e.d && e.d.boss && false)) { P.hp = Math.min(P.maxhp, P.hp + 3); cnt('fin'); } } catch (er) { fail('fin', er); }
      return r;
    };
    for (const k of Object.keys(_k)) try { killEnemy[k] = _k[k]; } catch (e) { }
    if (typeof shardGain === 'function') {
      const _sg = shardGain;
      shardGain = function (n, e) {
        const v = _sg.apply(this, arguments);
        try { if (inKill && has(10) && v > 0 && RUN.k18) { RUN.k18.frac += v * 0.1; const add = Math.floor(RUN.k18.frac); if (add > 0) { RUN.k18.frac -= add; RUN.shardsRun = (RUN.shardsRun || 0) + add; cnt('shard'); } } } catch (er) { fail('shard', er); }
        return v;
      };
      for (const k of Object.keys(_sg)) try { shardGain[k] = _sg[k]; } catch (e) { }
    }
    // 9: parry window +0.02 s
    if (typeof hurtPlayer === 'function') {
      const _hp = hurtPlayer;
      hurtPlayer = function () {
        let st = null;
        try {
          if (has(9) && P.shieldUp && P.off === 'shield') { const w = 0.22 * (P.mods && P.mods.oath ? 1.5 : 1); if (P.shieldT >= w && P.shieldT < w + 0.02) { st = P.shieldT; P.shieldT = w - 0.0001; cnt('parry'); } }
        } catch (e) { fail('parry', e); }
        try { return _hp.apply(this, arguments); } finally { if (st !== null) P.shieldT = Math.max(P.shieldT, st); }
      };
      for (const k of Object.keys(_hp)) try { hurtPlayer[k] = _hp[k]; } catch (e) { }
    }
    M.hooked = 1;
  };
  setTimeout(hook, 1200);
})();
