// ===== fndB1: boss killability fixes (owner pt682u: "make sure none of them are broken too like you cant kill them") =====
// Root cause: every boss goes intangible for a transition (VK mist, phase-2 'frenzy'/'answer'/'forge'/'oath'/'throne'/'ascend'/'shatter',
// spider 'ceiling'), and only that state's own branch clears it. A stagger that lands in between (shield parry staggers any src boss,
// game.js:378; posture break) runs the AI's stagger branch first -> 'stagger' -> 'chase' with intangible still true: the boss fights on,
// fully visible, and damageEnemy ignores every hit forever (m36 fixed exactly this for the colossus only).
// Kill switches: ?fndB1=0 (all), ?fndB1keep=0 (protect the transition from staggers), ?fndB1dog=0 (stuck-intangible watchdog),
// ?fndB1fin=0 (finisher-chain limit), ?fndB1tune=0 (per-boss HP/damage table; ON by default: spider 1.2/1.1, matriarch 1.1/1.1, minotaur 1.25/1.0).
(function () {
  const Q = new URLSearchParams(location.search), f = (k, d) => { const v = Q.get(k); return v === null ? d : v !== '0'; };
  const ON = f('fndB1', true);
  const M = window.FNDB1 = { on: ON, k: { keep: ON && f('fndB1keep', true), dog: ON && f('fndB1dog', true), fin: ON && f('fndB1fin', true), tune: ON && f('fndB1tune', true) }, n: {}, err: [], log: [] };
  if (!ON) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (w, e) => { if (M.err.length < 20) M.err.push(w + ': ' + (e && e.message || e)); };
  // states in which a boss is MEANT to be intangible (its own branch clears the flag on the way out)
  const LEGIT = { vknight: ['mist'], spider: ['ceiling'], colossus: ['collapse'], alphawolf: ['frenzy'], matriarch: ['shatter'], minotaur: ['frenzy'],
    witch: ['answer'], cerberax: ['forge'], uknight: ['oath', 'kneel'], lich: ['throne', 'ascend', 'dormant'] };
  // states that are never meant to be intangible once the fight is on
  const COMBAT = new Set(['chase', 'stagger', 'windup', 'strike', 'recover', 'rage', 'pant', 'crack', 'stun']);
  function isFightBoss(e) { return e && e.alive && e.d && e.d.boss && !e.m20boss && e.awake && G.boss === e; }
  function poll(fn, tries) { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail('poll', e); } if (!ok && ++n < (tries || 80)) setTimeout(go, 50); }; go(); }
  poll(() => {
    if (typeof updateEnemy !== 'function') return false; if (updateEnemy._fndB1) return true;
    const _ue = updateEnemy;
    updateEnemy = function (e, dt) {
      if (M.k.tune && e && e.d && e.d.boss && !e._b1tuned && !e.awake) { try { e._b1tuned = 1; const t = TUNE[e.type]; if (t && t[0] !== 1) { e.maxhp = Math.round(e.maxhp * t[0]); e.hp = e.maxhp; cnt('tuneHp'); } } catch (er) { fail('tune', er); } }
      if (!isFightBoss(e)) return _ue.apply(this, arguments);
      const legit = LEGIT[e.type] || [];
      if (M.k.tune && !e._b1tuned) { try { e._b1tuned = 1; const t = TUNE[e.type]; if (t && t[0] !== 1) { const k = e.hp / e.maxhp; e.maxhp = Math.round(e.maxhp * t[0]); e.hp = Math.round(e.maxhp * k); cnt('tuneHp'); } } catch (er) { fail('tune', er); } }
      try {
        // keep: a stagger that lands during the intangible transition is dropped and the transition resumes where it was
        if (M.k.keep && e._b1s && e.intangible && e.state !== e._b1s.state && (e.state === 'stagger' || e.stagger > 0) && legit.includes(e._b1s.state)) {
          e.state = e._b1s.state; e.st = e._b1s.st; e.stagger = 0; e.atk = e._b1s.atk; cnt('keep_' + e.type); M.log.push(['keep', e.type, e.state, +G.t.toFixed(2)]);
        }
      } catch (er) { fail('keep', er); }
      const r = _ue.apply(this, arguments);
      try {
        if (e.intangible && legit.includes(e.state)) e._b1s = { state: e.state, st: e.st, atk: e.atk }; else e._b1s = null;
        // dog: intangible in a plain combat state for > 0.3 s = stuck -> clear it (and undo the VK mist look)
        if (M.k.dog && e.intangible && COMBAT.has(e.state) && e.state !== 'intro') {
          e._b1t = (e._b1t || 0) + dt;
          if (e._b1t > 0.3) { e.intangible = false; e._b1t = 0; if (e.type === 'vknight') { e.mistTo = null; e.mistA = 1; } cnt('dog_' + e.type); M.log.push(['dog', e.type, e.state, +G.t.toFixed(2)]); }
        } else e._b1t = 0;
      } catch (er) { fail('dog', er); }
      return r;
    };
    for (const x of Object.keys(_ue)) updateEnemy[x] = _ue[x]; updateEnemy._fndB1 = 1; return true;
  });
  // ---- fin: a finisher on a boss resets its poise and shuts posture-breaks (and so re-stagger -> finisher) for 6 s. Without it a stuck Minotaur
  // (finisher 150 x stage mult x 1.5 x 1.3 poise > 280) re-staggered after every finisher and died to ~19 chained finishers in 33 s. ----
  poll(() => {
    if (typeof damageEnemy !== 'function') return false; if (damageEnemy._fndB1) return true;
    const _de = damageEnemy;
    damageEnemy = function (e, dmg, o) {
      let B = false;
      try { B = M.k.fin && e && e.d && e.d.boss && e.alive; if (B && e._b1fin != null && G.t - e._b1fin < 6 && e.state !== 'stagger') { e.poise = -1e5; cnt('finBlock'); } } catch (er) { fail('fin', er); }
      const r = _de.apply(this, arguments);
      try { if (B && o && o.src === 'finisher') { e._b1fin = G.t; e.poise = 0; if ('stuck' in e) e.stuck = false; cnt('fin'); } } catch (er) { fail('fin2', er); }
      return r;
    };
    for (const x of Object.keys(_de)) damageEnemy[x] = _de[x]; damageEnemy._fndB1 = 1; return true;
  });
  // ---- tune (draft, OFF by default): per-stage boss HP / damage multipliers on top of the current numbers ----
  const TUNE = { // type: [hpMul, dmgMul]; everything not listed stays 1/1 (owner: bosses get hard, no nerfs)
    vknight: [1, 1], spider: [1.2, 1.1], colossus: [1, 1], alphawolf: [1, 1], matriarch: [1.1, 1.1], minotaur: [1.25, 1], witch: [1, 1], cerberax: [1, 1], uknight: [1, 1], lich: [1, 1] };
  M.TUNE = TUNE;
  if (M.k.tune && typeof rogueEnemyDmg === 'function') {
    const _rd = rogueEnemyDmg;
    rogueEnemyDmg = function (dmg, opt) { let v = _rd.apply(this, arguments); try { const b = G.boss, t = b && TUNE[b.type]; const s = opt && opt.src; if (t && t[1] !== 1 && typeof v === 'number' && (s === b || (!s && b.alive && b.awake))) { v = Math.round(v * t[1]); if (window.FNDT && FNDT.on && P && P.maxhp) v = Math.min(v, Math.max(1, Math.floor(P.maxhp * 0.35))); } } catch (er) { fail('tune', er); } return v; };
    for (const x of Object.keys(_rd)) rogueEnemyDmg[x] = _rd[x];
  }
})();
