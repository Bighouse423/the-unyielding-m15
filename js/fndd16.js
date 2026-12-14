// ===== fndD16 (fndS16 round, owner pt721u): death sounds for the foes that had none.
//   ?fndD16=0  off = fndS14a exactly (also ?fndS16=0)     ?fndD16r=0 regular foes off     ?fndD16m=0 mini / side-floor bosses off
// FINDING: SFX.FAM names a death family for only 17 of the 77 foe types. killEnemy plays SFX.ev('death_' + (FAM[type] || '-')); there is no
// 'death_-' sample, so every other foe (19 regular foes, 29 mini / side-floor bosses of m13/m14/m15/m20/m38, plus the phylactery)
// died with only the generic gib / collapse synth. m30 / m36 only layer HIT sounds (m36 adds a death2_<family> alternate to an existing death_<family>).
// FIX: when killEnemy asks for death_-, play the existing family sample that fits the creature (undead, beast, winged, spirit, armored; the
// five families already in the game, no new sound files). SFX.FAM is NOT edited, so the growl / attack cries, m36 hit material and m9 death
// effects keep reading exactly what they read before. Bosses (boss_death) and foes that already have a family are untouched.
(function () {
  'use strict';
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndD16') || z('fndS16');
  const M = window.FNDD16 = { v: 'fndD16a', on: !off, k: {}, n: {}, err: [] };
  for (const k of ['r', 'm']) M.k[k] = !off && !z('fndD16' + k);
  const REG = { phyl: 'spirit', m13bastion: 'armored', m13cantor: 'undead', m13leaper: 'beast', m13stalker: 'beast', m20arbalest: 'undead', m20murder: 'winged',
    m20wight: 'spirit', m20drowned: 'undead', m20gravedigger: 'undead', m20wisp: 'spirit', m20ghoul: 'beast', m20thrall: 'armored', m20slag: 'beast', m20leech: 'beast',
    m38hurler: 'undead', m38bellringer: 'undead', m38wraith: 'spirit', m38maiden: 'undead' };
  const MINI = { m13butcher: 'beast', m13abbess: 'spirit', m14gargoyle: 'winged', m14knell: 'undead', m14penance: 'undead', m14vigil: 'spirit', m14houndmaster: 'beast',
    m15sexton: 'undead', m15ferrum: 'armored', m20roofer: 'armored', m20abbot: 'spirit', m20huntmaster: 'beast', m20cistern: 'beast', m20spire: 'armored', m20oathbound: 'armored',
    m20gravewarden: 'undead', m20broodkeeper: 'beast', m20osssaint: 'undead', m20assembler: 'armored', m20matriarch: 'winged', m20horologist: 'armored', m20champion: 'armored',
    m20lanista: 'armored', m20debtreaper: 'spirit', m20boghag: 'spirit', m20ashherald: 'spirit', m20forgefather: 'armored', m20captain: 'armored', m20soulwright: 'spirit', m20thornabbess: 'spirit' };
  M.map = { reg: REG, mini: MINI };
  M.st = () => ({ on: M.on, k: Object.assign({}, M.k), n: Object.assign({}, M.n), err: M.err.slice(), hooked: M.hooked | 0 });
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + String(e && e.message || e)); };
  let cur = null, nP = 0;
  const hook = () => {
    if (typeof killEnemy !== 'function' || typeof SFX === 'undefined' || typeof SFX.ev !== 'function' || !window.M36 || typeof G === 'undefined') { if (++nP < 300) setTimeout(hook, 200); else if (typeof killEnemy === 'function' && typeof SFX !== 'undefined') go(); return; }
    go();
  };
  const go = () => {
    const _k = killEnemy;
    killEnemy = function (e) { const p = cur; cur = e; try { return _k.apply(this, arguments); } finally { cur = p; } };
    for (const k of Object.keys(_k)) try { killEnemy[k] = _k[k]; } catch (er) { }
    const _ev = SFX.ev;
    SFX.ev = function (name) {
      try {
        if (name === 'death_-' && cur && cur.d && !cur.d.boss) {
          const t = cur.type, f = (M.k.r && REG[t]) || (M.k.m && MINI[t]);
          if (f) { const a = Array.prototype.slice.call(arguments); a[0] = 'death_' + f; const r = _ev.apply(this, a); if (r) cnt(f); return r; }
        }
      } catch (er) { fail('ev', er); }
      return _ev.apply(this, arguments);
    };
    for (const k of Object.keys(_ev)) try { SFX.ev[k] = _ev[k]; } catch (er) { }
    M.hooked = 1;
  };
  setTimeout(hook, 600);
})();
