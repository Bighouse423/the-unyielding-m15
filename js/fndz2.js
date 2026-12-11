'use strict';
// ===== fndZ2 (owner follow-up to t666u: finish the playtest - hub, prologue, death/win screens, menus, more seeds). Runtime override, text only.
//   ?fndZ2=0       master off = the fndZ pin (a84e70d6): nothing below runs
//   ?fndZ2feats=0  FEATS list text kept as it was. ON: the boss feats read "Defeat the Vampire Knight." (they read "Defeat The vampire knight.",
//                  "Defeat Sir valcor.", "Defeat The blood moon alpha." - m9.js:58 lower-cased every boss name), and the altar-weapon feats use the
//                  altar's own weapon name (feat said SPIKED CHAIN WHIP, the altar and the game say HOLY CHAIN WHIP).
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndZ2');
  const M = window.FNDZ2 = { on: !off, k: {}, n: {}, err: [], v: 'fndZ2a' };
  //   ?fndZ2lore=0   floor page f8u (THE HELLFORGE II) kept as it was. ON: "fell on the city for three hundred years" -> "four hundred years" (the rest of the lore counts four hundred).
  for (const k of ['feats', 'lore']) M.k[k] = !off && !z('fndZ2' + k);
  M.st = () => ({ on: M.on, k: Object.assign({}, M.k), n: Object.assign({}, M.n), err: M.err.slice() });
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + String(e && e.message || e)); };
  const SMALL = { the: 1, of: 1, a: 1 };
  const cap = s => s.split(' ').map((w, i) => (i > 0 && SMALL[w.toLowerCase()]) ? w.toLowerCase() : (i === 0 && SMALL[w.toLowerCase()] ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())).join(' ');
  function feats() {
    const A = window.ACH; if (!A || !Array.isArray(A.list) || !A.list.length) return false;
    let hit = 0;
    for (const a of A.list) {
      try {
        if (a.id === 'boss_lich' || !/^boss_/.test(a.id)) continue;
        const m = /^Defeat (.+)\.$/.exec(a.d || ''); if (!m) continue;
        const nd = 'Defeat ' + cap(m[1]) + '.'; if (nd !== a.d) { a.d = nd; hit++; cnt('boss'); }
      } catch (e) { fail('boss', e); }
    }
    try {
      if (typeof UPG !== 'undefined') for (const a of A.list) {
        const m = /^m59_w_(\w+)$/.exec(a.id); if (!m) continue; const u = UPG.find(q => q.id === m[1]); if (!u || !u.name) continue;
        const want = 'ARMED: ' + String(u.name).toUpperCase();
        if (a.n !== want) { a.n = want; a.d = 'Unlock the ' + cap(String(u.name)).replace(/^the /, 'the ') + ' at the altar.'; hit++; cnt('weapon'); }
      }
    } catch (e) { fail('weapon', e); }
    return true;
  }
  if (M.k.feats) {
    let n = 0; const go = () => { try { if (!feats() && ++n < 400) setTimeout(go, 100); else if (n < 400) { setTimeout(feats, 1500); setTimeout(feats, 6000); } } catch (e) { fail('feats', e); } };
    setTimeout(go, 50);
  }
  function lore() {
    const M20 = window.M20; if (!M20 || !Array.isArray(M20.FLOORPAGES) || !M20.FLOORPAGES.length) return false;
    try {
      const f = M20.FLOORPAGES.find(q => q && q.id === 'f8u');
      if (f && typeof f.text === 'string' && f.text.indexOf('fell on the city for three hundred years') >= 0) { f.text = f.text.replace('fell on the city for three hundred years', 'fell on the city for four hundred years'); cnt('lore'); }
    } catch (e) { fail('lore', e); }
    return true;
  }
  if (M.k.lore) {
    let n = 0; const go = () => { try { if (!lore() && ++n < 400) setTimeout(go, 100); else if (n < 400) { setTimeout(lore, 1500); setTimeout(lore, 6000); } } catch (e) { fail('lore', e); } };
    setTimeout(go, 50);
  }
})();
