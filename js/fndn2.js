'use strict';
// ===== fndN2: New Game+ (owner pt697u, round 2). The Daily Descent (seeded run, one a day) and the Boss Rush already exist on the
// CHALLENGES page (m12f/m59), so fndN2 adds the missing piece: NEW GAME+ after the ending.
//   - one title-menu row, NEW GAME+ (same font, colours and spacing as the other rows), shown only once the Lich King has fallen.
//     Before that the title menu is exactly as before. While a saved run shows CONTINUE the row waits (the frame holds 11 rows).
//   - it goes through the hub like NEW RUN (loadout, altar, difficulty all the same) and marks that run as NG+ level N.
//   - NG+ N: regular foes x(1+0.2N) HP and x(1+0.15N) damage, bosses x(1+0.15N) HP. Bosses' patterns, the stage 3/6 weapon unlocks,
//     the m20fix rollback, the shield rules, prices, boons and shards are untouched. Winning NG+ N opens NG+ N+1 (max 5).
//   - normal runs, the Daily Descent and the Boss Rush are untouched (they never carry the NG+ mark).
// Flags: ?fndN2=0 everything off (fndH2 exactly). ?fndN2ng=0 no NG+ row. ?fndN2test=1 shows the row without a win (testing only).
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q), off = z('fndN2');
  const K = { ng: !off && !z('fndN2ng') };
  const M = window.FNDN2 = { on: !off, k: K, n: {}, err: [], v: 'fndN2b', pending: 0 };
  if (off || !K.ng) return;
  const cp = (f, g) => { for (const x of Object.keys(f)) try { g[x] = f[x]; } catch (e) { } };   // keep the other mods' hook markers (_m21h, _m21r ...)
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (t, e) => { if (M.err.length < 20) M.err.push(t + ': ' + (e && e.message || e)); };
  const MAX = 5, KEY = 'tub_fndn2';
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } };
  const st = M.st = Object.assign({ next: 1, best: 0, runs: 0, cur: null }, load());
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { } };
  const won = () => /[?&]fndN2test=1/.test(Q) || !!(typeof SAVE !== 'undefined' && SAVE && ((SAVE.stats && SAVE.stats.wins) || (SAVE.best && SAVE.best.win))) || !!(window.ACH && ACH.has && ACH.has('win'));
  const lvl = () => Math.max(1, Math.min(MAX, st.next | 0 || 1));
  const label = () => 'NEW GAME+' + (lvl() > 1 ? ' ' + lvl() : '');
  M.level = () => (typeof RUN !== 'undefined' && RUN.on && !RUN.hub && RUN.fndN2) | 0;
  const K_ = { hp: l => 1 + 0.2 * l, dmg: l => 1 + 0.15 * l, boss: l => 1 + 0.15 * l };
  M.mult = K_;

  // ---- title row ----
  function keepRow() {
    if (!window.M12 || !M12.MENU) return;
    const i = M12.MENU.findIndex(m => m.id === 'fndN2');
    // the title frame holds 11 rows (pubcheck 'title footer on screen'); while CONTINUE (a saved run) makes it 11 without us, the row
    // waits until that run is finished or abandoned, so the menu never grows past its frame
    const others = M12.MENU.length - (i >= 0 ? 1 : 0);
    if (!won() || others >= 11) { if (i >= 0) { M12.MENU.splice(i, 1); if (M12.TM && M12.TM.sel >= M12.MENU.length) M12.TM.sel = M12.MENU.length - 1; cnt('hide'); } return; }
    if (i >= 0) { M12.MENU[i].l = label(); return; }
    let j = M12.MENU.findIndex(m => m.id === 'm59modes'); if (j < 0) j = M12.MENU.findIndex(m => m.id === 'play');
    M12.MENU.splice(j + 1, 0, { id: 'fndN2', l: label() }); cnt('row');
  }
  function hookAct() {
    if (!window.M12 || !M12.menuAct || M12.menuAct._fndN2) return !!(window.M12 && M12.menuAct && M12.menuAct._fndN2);
    const _a = M12.menuAct;
    M12.menuAct = function (id) {
      if (id === 'fndN2') {
        M.pending = lvl(); M.pickT = performance.now(); cnt('pick');
        if (M12.onPlay && M12.onPlay()) return;      // same path as NEW RUN (m12a activate 'play')
        if (typeof enterHub === 'function') enterHub(); else newRun();
        return;
      }
      return _a.apply(this, arguments);
    };
    M12.menuAct._fndN2 = 1; return true;
  }
  // ---- mark the run ----
  function hookRun() {
    if (typeof newRun !== 'function' || newRun._fndN2) return typeof newRun === 'function';
    const _n = newRun;
    newRun = function () {
      const p = M.pending; M.pending = 0;
      const r = _n.apply(this, arguments);
      try {
        if (p && !RUN.m59rush && !RUN.m12daily) {
          RUN.fndN2 = p; st.cur = { seed: RUN.seed, lv: p }; st.runs++; save(); cnt('start');
          setTimeout(() => { try { if (RUN.fndN2 && G.state === 'play') toast('NEW GAME+ ' + p, 'Foes hit harder and last longer. Your unlocks stay.', '#ffb070', 4); } catch (e) { } }, 4600);
        } else if (st.cur) { st.cur = null; save(); }
      } catch (e) { fail('mark', e); }
      return r;
    };
    cp(_n, newRun); newRun._fndN2 = 1; return true;
  }
  function hookWin() {
    if (typeof startWin !== 'function' || startWin._fndN2) return typeof startWin === 'function';
    const _w = startWin;
    startWin = function () {
      try {
        const l = RUN.fndN2 | 0;
        if (l) { st.best = Math.max(st.best | 0, l); st.next = Math.min(MAX, Math.max(st.next | 0, l + 1)); st.cur = null; save(); cnt('win');
          try { if (window.ACH && ACH.unlock) ACH.unlock('n2_ngwin'); if (l >= MAX && window.ACH) ACH.unlock('n2_ng5'); } catch (e) { } }
      } catch (e) { fail('win', e); }
      return _w.apply(this, arguments);
    };
    cp(_w, startWin); startWin._fndN2 = 1; return true;
  }
  function hookHurt() {
    if (typeof hurtPlayer !== 'function' || hurtPlayer._fndN2) return typeof hurtPlayer === 'function';
    const _h = hurtPlayer;
    hurtPlayer = function (dmg) {
      const l = M.level();
      if (l && typeof dmg === 'number' && dmg > 0) { const a = Array.prototype.slice.call(arguments); a[0] = dmg * K_.dmg(l); cnt('dmg'); return _h.apply(this, a); }
      return _h.apply(this, arguments);
    };
    cp(_h, hurtPlayer); hurtPlayer._fndN2 = 1; return true;
  }
  // ---- toughen foes as they appear (NG+ runs only) ----
  function scaleFoes() {
    const l = M.level(); if (!l || typeof G === 'undefined' || !G.enemies) return;
    for (const e of G.enemies) {
      if (!e || e._fndN2 || !e.alive) continue;
      const k = (e.d && e.d.boss) ? K_.boss(l) : K_.hp(l);
      if (typeof e.hp === 'number') e.hp = Math.round(e.hp * k);
      if (typeof e.maxhp === 'number') e.maxhp = Math.round(e.maxhp * k);
      e._fndN2 = l; cnt('foe');
    }
  }
  function resume() {
    if (typeof RUN === 'undefined' || !RUN.on || RUN.hub || RUN.fndN2 || !st.cur) return;
    if (st.cur.seed === RUN.seed && !RUN.m59rush && !RUN.m12daily) { RUN.fndN2 = st.cur.lv | 0; cnt('resume'); }
  }
  (function addFeats(t) {
    try { if (window.ACH && ACH.list) { if (!ACH.list.find(a => a.id === 'n2_ngwin')) ACH.list.push({ id: 'n2_ngwin', n: 'ONCE MORE, UNBROKEN', d: 'Win a New Game+ descent.' });
      if (!ACH.list.find(a => a.id === 'n2_ng5')) ACH.list.push({ id: 'n2_ng5', n: 'THE FIFTH DAWN', d: 'Win New Game+ 5.' }); return; } } catch (e) { }
    if ((t || 0) < 200) setTimeout(() => addFeats((t || 0) + 1), 150);
  })();
  let tries = 0;
  (function hook() {
    let ok = true;
    for (const [n, f] of [['act', hookAct], ['run', hookRun], ['win', hookWin], ['hurt', hookHurt]]) { try { if (!f()) ok = false; } catch (e) { fail(n, e); ok = false; } }
    if (ok) { M.hooked = 1; setInterval(() => { try { keepRow(); resume(); scaleFoes(); if (M.pending && typeof G !== 'undefined' && G.state === 'title' && performance.now() - (M.pickT || 0) > 1500) M.pending = 0; /* back on the title: the pick is dropped */ if (typeof RUN !== 'undefined' && RUN.fndN2 && (RUN.m59rush || RUN.m12daily)) { RUN.fndN2 = 0; st.cur = null; save(); } } catch (e) { fail('tick', e); } }, 100); return; }
    if (++tries < 300) setTimeout(hook, 100);
  })();
})();
