// ===== fndQ5 (fndS5 round, owner t714u): less text in a fight. Display only.
//   ?fndQ5=0      master off = fndF4 exactly (also ?fndS5=0)
//   ?fndQ5num=0   floating hit numbers / words are not capped
//   ?fndQ5feat=0  FEAT UNLOCKED popups are not held during fights
// Floating combat text: at most 7 on screen. When an 8th arrives, the oldest plain hit number goes first (kill / big numbers
// and status words like CRUSH, BLOCKED, WARDED stay longest). Numbers are combat feedback, not story; nothing else changes.
// FEAT UNLOCKED popups (bottom right) wait while a fight is on (a boss awake, or an awake foe within 8 tiles), up to 15 s,
// then show as before. The feat itself is unlocked and saved at once, exactly as before.
(function () {
  'use strict';
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndQ5') || z('fndS5');
  const M = window.FNDQ5 = { v: 'fndQ5a', on: !off, k: {}, n: {}, err: [], CAP: 7, peak: 0 };
  for (const k of ['num', 'feat']) M.k[k] = !off && !z('fndQ5' + k);
  M.st = () => ({ on: M.on, k: Object.assign({}, M.k), n: Object.assign({}, M.n), err: M.err.slice(), peak: M.peak, held: HOLD.q.length });
  const HOLD = { q: [], since: 0 };
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + String(e && e.message || e)); };
  const poll = (fn, d0) => { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail('poll', e); ok = true; } if (!ok && ++n < 600) setTimeout(go, 100); }; setTimeout(go, d0 || 400); };
  const cp = (a, b) => { for (const k of Object.keys(a)) try { b[k] = a[k]; } catch (e) { } };
  const isNum = d => /^[+-]?\d+$/.test(String(d.txt || ''));
  function trim() {
    const A = G.dmgNums; if (!A || A.length <= M.CAP) return;
    while (A.length > M.CAP) {
      let j = -1;
      for (let i = 0; i < A.length; i++) { const d = A[i]; if (isNum(d) && !d.kill && !d.big) { j = i; break; } }
      if (j < 0) for (let i = 0; i < A.length; i++) { if (!A[i].kill) { j = i; break; } }
      if (j < 0) j = 0;
      A.splice(j, 1); cnt('trim');
    }
  }
  if (M.k.num) poll(() => {
    if (typeof dmgNum !== 'function' || typeof G === 'undefined') return false;
    const _d = dmgNum;
    dmgNum = function () { const r = _d.apply(this, arguments); try { if (G.dmgNums) { M.peak = Math.max(M.peak, G.dmgNums.length); trim(); } } catch (e) { fail('num', e); } return r; };
    cp(_d, dmgNum); return true;
  });
  function fight() {
    try {
      const b = G.boss; if (b && b.alive && b.awake && RUN && !RUN.hub) return true;
      for (const e of G.enemies) if (e.alive && e.awake && !e.hidden && Math.hypot(e.x - P.x, e.y - P.y) < 8) return true;
    } catch (e) { }
    return false;
  }
  if (M.k.feat) poll(() => {
    if (!window.ACH || !Array.isArray(ACH.q) || typeof frameInner !== 'function') return false;
    const _fi = frameInner;
    frameInner = function () {
      try {
        if (G.state === 'play' && !G.paused) {
          const now = performance.now();
          if (ACH.q.length && !ACH.cur && fight()) { if (!HOLD.q.length) HOLD.since = now; HOLD.q.push(...ACH.q.splice(0)); cnt('featHeld'); }
          if (HOLD.q.length && !ACH.cur && (!fight() || now - HOLD.since > 15000)) { ACH.q.unshift(...HOLD.q.splice(0)); cnt('featShown'); }
        } else if (HOLD.q.length && G.state !== 'play') { ACH.q.unshift(...HOLD.q.splice(0)); }
      } catch (e) { fail('feat', e); }
      return _fi.apply(this, arguments);
    };
    cp(_fi, frameInner); return true;
  });
})();
