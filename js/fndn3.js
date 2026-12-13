'use strict';
// ===== fndN3: New Game+ always reachable after the first win (owner t700u "Nice.  Fix it", relayed as pt700u).
// fndN2 put NEW GAME+ on its own title row, but hid that row while a saved run showed CONTINUE (the title frame holds 11 rows).
// fndN3 removes the separate row and puts New Game+ on the NEW RUN row instead, using the left/right cycle that row already has
// for difficulty (same < > marks, same colours, same footer line): after the first win the cycle gains one more stop,
//   PILGRIM <-> BARON <-> UNYIELDING <-> NEW GAME+ N
// and ENTER on that stop starts New Game+ (through the hub, like NEW RUN). The title menu keeps its rows, spacing and frame
// whether or not CONTINUE shows. Difficulty is not changed while the NEW GAME+ stop is showing.
// Master ?fndN3=0 = fndN2 exactly (separate row, hidden while CONTINUE shows). ?fndN2=0 turns New Game+ off entirely.
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q), off = z('fndN3');
  const M = window.FNDN3 = { on: !off, n: {}, err: [], v: 'fndN3a', sel: false };
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (t, e) => { if (M.err.length < 20) M.err.push(t + ': ' + (e && e.message || e)); };
  const cp = (f, g) => { for (const x of Object.keys(f)) try { g[x] = f[x]; } catch (e) { } };
  const won = () => /[?&]fndN2test=1/.test(Q) || !!(typeof SAVE !== 'undefined' && SAVE && ((SAVE.stats && SAVE.stats.wins) || (SAVE.best && SAVE.best.win))) || !!(window.ACH && ACH.has && ACH.has('win'));
  const live = () => !!(window.FNDN2 && FNDN2.on && FNDN2.k && FNDN2.k.ng);
  const avail = () => live() && won();
  const lvl = () => { const n = window.FNDN2 && FNDN2.st ? FNDN2.st.next | 0 : 1; return Math.max(1, Math.min(5, n || 1)); };
  const diff = () => { try { return (window.OPT && OPT.S ? OPT.S.m12diff | 0 : 1); } catch (e) { return 1; } };
  const dl = () => { try { return M12.mode().l; } catch (e) { return ''; } };
  M.active = () => M.sel && avail();

  // ---- no separate row: the title menu keeps its own rows
  function dropRow() {
    if (!window.M12 || !M12.MENU) return;
    const i = M12.MENU.findIndex(m => m.id === 'fndN2');
    if (i >= 0) { M12.MENU.splice(i, 1); if (M12.TM && M12.TM.sel >= M12.MENU.length) M12.TM.sel = M12.MENU.length - 1; cnt('rowDropped'); }
  }
  // ---- left/right on NEW RUN: one more stop after the difficulties
  function keys() {
    if (typeof G === 'undefined' || G.state !== 'title' || !window.M12 || !M12.TM || !M12.MENU || M12.TM.ctrl) return;
    if (window.OPT && OPT.open) return;
    if (!avail()) { M.sel = false; return; }
    const m = M12.MENU[M12.TM.sel]; if (!m || m.id !== 'play') return;
    const L = !!(KP.ArrowLeft || KP.KeyA || KP.PadLeft), Rr = !!(KP.ArrowRight || KP.KeyD || KP.PadRight);
    if (!L && !Rr) return;
    const d = diff(), dir = L ? -1 : 1;
    let eat = false;
    if (M.sel) {                                   // leaving the NEW GAME+ stop: back to the difficulty it sits after / before
      M.sel = false; eat = true;
      const want = dir > 0 ? 0 : 2; if (want !== d && M12.cycleDiff) M12.cycleDiff(want - d);
      cnt('leave');
    } else if ((dir > 0 && d === 2) || (dir < 0 && d === 0)) { M.sel = true; eat = true; cnt('enter'); }
    if (eat) { try { SFX.play('clink', 0.3); } catch (e) { } for (const k of ['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD', 'PadLeft', 'PadRight']) delete KP[k]; }
  }
  // ---- ENTER on the NEW GAME+ stop starts New Game+ (m12a calls its own activate, so the pick is made here, before the frame reads Enter)
  function enter() {
    if (!M.active() || typeof G === 'undefined' || G.state !== 'title' || !M12.TM || !M12.MENU) return;
    if (window.OPT && OPT.open) return;
    const m = M12.MENU[M12.TM.sel]; if (!m || m.id !== 'play') return;
    if (!(KP.Enter || KP.Space || KP.PadOK || KP.PadStart || MBP[0])) return;
    try { FNDN2.pending = lvl(); FNDN2.pickT = performance.now(); M.sel = false; cnt('start'); } catch (e) { fail('start', e); }
  }
  // ---- label + footer on the NEW RUN row while the NEW GAME+ stop shows: the title's own text() calls are renamed as they
  // are drawn (same place, font and colours), so nothing is painted over.
  const swap = s => {
    if (typeof s !== 'string' || !M.active()) return s;
    const pre = s.startsWith('> ') ? '> ' : '', post = s.endsWith(' <') ? ' <' : '';
    let core = s.slice(pre.length, s.length - post.length); const fp = core.startsWith('< > ') ? '< > ' : ''; core = core.slice(fp.length);
    if (core.startsWith('NEW RUN - ')) return pre + 'NEW GAME+' + (lvl() > 1 ? ' ' + lvl() : '') + ' - ' + core.slice(10) + post;
    try { if (window.M12 && M12.B && M12.B.MODES.some(m => m.d === core)) return pre + fp + 'New Game+: foes hit harder and last longer.' + post; } catch (e) { }
    return s;
  };
  function hookText() {   // the title draws through m12a's private copy of text(), which still runs window.TXHOOK: wrap that chain from the outside
    if (text._fndN3) return true;
    const d = Object.getOwnPropertyDescriptor(window, 'TXHOOK');
    const inTitle = () => typeof G !== 'undefined' && G.state === 'title' && !(window.OPT && OPT.open);   // m17tt redraws the menu after m12a clears M12.inTitle
    const post = f => function (s) { if (f) s = f(s); try { if (inTitle()) { const n = swap(s); if (n !== s) cnt('swap'); return n; } } catch (e) { fail('tx', e); } return s; };
    if (d && d.get) {
      let inner = d.set ? null : null;
      const prevGet = d.get, prevSet = d.set;
      // fnds: getter returns composed(s) = mine(s) then prev(s); setter stores prev. Keep that, add our swap after it.
      Object.defineProperty(window, 'TXHOOK', { configurable: true, get: function () { return post(prevGet.call(window)); }, set: function (f) { if (prevSet) prevSet.call(window, f); } });
    } else {
      let cur = post(window.TXHOOK);
      Object.defineProperty(window, 'TXHOOK', { configurable: true, get: function () { return cur; }, set: function (f) { cur = post(f); } });
    }
    text._fndN3 = 1; return true;
  }
  function hookDraw() {
    if (typeof drawTitle !== 'function' || drawTitle._fndN3) return typeof drawTitle === 'function';
    const _d = drawTitle;
    drawTitle = function () { try { dropRow(); } catch (e) { fail('drop', e); } return _d.apply(this, arguments); };
    cp(_d, drawTitle); drawTitle._fndN3 = 1; return true;
  }
  function hookFrame() {
    if (typeof frameInner !== 'function' || frameInner._fndN3) return typeof frameInner === 'function';
    const _f = frameInner;
    frameInner = function () { try { dropRow(); keys(); enter(); } catch (e) { fail('frame', e); } return _f.apply(this, arguments); };
    cp(_f, frameInner); frameInner._fndN3 = 1; return true;
  }
  let tries = 0;
  (function hook() {
    let ok = true;
    for (const [n, f] of [['text', hookText], ['draw', hookDraw], ['frame', hookFrame]]) { try { if (!f()) ok = false; } catch (e) { fail(n, e); ok = false; } }
    if (ok) { M.hooked = 1; return; }
    if (++tries < 300) setTimeout(hook, 100);
  })();
})();
