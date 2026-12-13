'use strict';
// ===== fndH2: achievements top-up (owner pt697u, round 2). The game already has 97 Feats saved locally (SAVE.m9.ach) with an unlock toast,
// a Feats page in the CODEX, a Steamworks bridge (M12.STEAM -> M12DESKTOP.steam in the Electron wrapper, desktop/steam.js using
// steamworks.js; a no-op in the browser) and a 97-row Steamworks kit (steamprep/achievements). fndH2 adds the round-2 feats that were
// missing from the briefed categories and wires them into that same bridge. Master ?fndH2=0 = fndB2 exactly (the 97 feats unchanged).
//   ?fndH2feats=0  the 6 new feats below (stage milestones + the quiet story beats)
//   ?fndH2steam=0  don't map the new feats into the Steam bridge (they still unlock in-game)
// Not counted in debug links (?stage= / ?boss= / ?kit=; ?fndH2test=1 lifts this for the test script only), the Boss Rush or the Daily Descent (stage milestones only).
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q), off = z('fndH2');
  const K = { feats: !off && !z('fndH2feats'), steam: !off && !z('fndH2steam') };
  const M = window.FNDH2 = { on: !off, k: K, n: {}, err: [], v: 'fndH2a' };
  if (off || !K.feats) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (t, e) => { if (M.err.length < 20) M.err.push(t + ': ' + (e && e.message || e)); };
  const FEATS = [
    ['fh2_halfway', 'HALFWAY DOWN', 'Reach stage 6 in a single descent.'],
    ['fh2_laststair', 'THE LAST STAIR', 'Reach the Lich\'s Throne in a single descent.'],
    ['fh2_candles', 'WHAT THEY LEFT', 'Read all eight memorial candles.'],
    ['fh2_keepsakes', 'KEEPSAKES', 'Find 5 left-behind things.'],
    ['fh2_listen', 'EAVESDROPPER', 'Overhear 5 conversations in the dark.'],
    ['fh2_rest', 'A MOMENT\'S PEACE', 'Rest at a checkpoint on 5 different stages.']
  ];
  M.feats = FEATS.map(f => f[0]);
  const DBG = () => !/[?&]fndH2test=1/.test(Q) && (/[?&](stage|boss|kit|depth)=/.test(Q) || (typeof DEBUGRUN !== 'undefined' && !!DEBUGRUN));
  const KEY = 'tub_fndh2';
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } };
  const store = load(); for (const k of ['mem', 'found', 'voice', 'rest']) store[k] = store[k] || {};
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { } };
  const unlock = id => { try { if (window.ACH && ACH.unlock && !ACH.has(id) && ACH.unlock(id)) { cnt('ach_' + id); push(id); } } catch (e) { fail('unlock', e); } };
  function push(id) {
    if (!K.steam) return;
    try { const S = window.M12 && M12.STEAM; if (S) { S.map[id] = S.map[id] || 'TU_' + id.toUpperCase(); S.push(id); } } catch (e) { fail('steam', e); }
  }
  function tick() {
    if (typeof G === 'undefined' || typeof RUN === 'undefined' || !window.ACH || DBG()) return;
    if (RUN.on && !RUN.hub && G.state === 'play' && !RUN.m59rush && !RUN.m12daily) {
      if ((RUN.stage | 0) >= 6) unlock('fh2_halfway');
      if ((RUN.stage | 0) >= 10) unlock('fh2_laststair');
    }
    // the quiet beats: count each stage once, across sessions
    let ch = 0;
    const take = (obj, rx, bin) => { if (!obj) return; for (const k of Object.keys(obj)) { const m = rx.exec(k); if (m && !store[bin][m[1]]) { store[bin][m[1]] = 1; ch = 1; } } };
    take(window.FNDS1 && FNDS1.seen, /^-?\d+:(\d+)$/, 'mem');
    take(window.FNDQ2 && FNDQ2.seen, /^-?\d+:(\d+):found$/, 'found');
    take(window.FNDQ2 && FNDQ2.seen, /^-?\d+:(\d+):voice$/, 'voice');
    take(window.FNDQ2 && FNDQ2.seen, /^-?\d+:(\d+):rest$/, 'rest');
    if (ch) save();
    const n = b => Object.keys(store[b]).length;
    if (n('mem') >= 8) unlock('fh2_candles');
    if (n('found') >= 5) unlock('fh2_keepsakes');
    if (n('voice') >= 5) unlock('fh2_listen');
    if (n('rest') >= 5) unlock('fh2_rest');
    M.counts = { mem: n('mem'), found: n('found'), voice: n('voice'), rest: n('rest') };
  }
  (function add(t) {
    try {
      if (window.ACH && ACH.list && ACH.has) {
        for (const [id, nm, d] of FEATS) if (!ACH.list.find(a => a.id === id)) ACH.list.push({ id, n: nm, d });
        try { const S = K.steam && window.M12 && M12.STEAM; if (S) for (const id of M.feats) S.map[id] = S.map[id] || 'TU_' + id.toUpperCase(); } catch (e) { fail('map', e); }
        // feats already earned on an earlier visit: re-sync them to Steam (Steam ignores repeats)
        setTimeout(() => { try { for (const id of M.feats) if (ACH.has(id)) push(id); } catch (e) { fail('resync', e); } }, 2000);
        setInterval(() => { try { tick(); } catch (e) { fail('tick', e); } }, 500);
        M.hooked = 1; return;
      }
    } catch (e) { fail('add', e); }
    if ((t || 0) < 200) setTimeout(() => add((t || 0) + 1), 150);
  })();
})();
