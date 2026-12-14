// ===== fndE6 (fndS6 round, owner pt718u "do em all", proposal E): less text over a boss fight. Display only.
//   ?fndE6=0       master off = fndS5b exactly (also ?fndS6=0)
//   ?fndE6tip=0    tutorial tips may pop up during a boss fight again
//   ?fndE6ban=0    DOUBLE/TRIPLE KILL banners in the middle of the screen again
//   ?fndE6word=0   minor status words are not trimmed
// tip:  while a boss (stage boss or a floor boss) is awake, a tutorial tip that is about to show waits and comes back, unread,
//       once the boss is down (or you leave). It never sits over the boss's health bar. Tips already half read finish normally.
// ban:  the multi-kill name (DOUBLE KILL, TRIPLE KILL ...) shows for 1.5 s as the hit counter's label (where CHAIN / BRUTAL /
//       MERCILESS sit), not as a big banner. Slow-mo, sound and the feat count are untouched.
// word: at most 2 minor floating words at once (CRUSH, BLOCK, BURN, BLEED, HASTED, FRENZY ...). Key reads (EXECUTE, RIPOSTE,
//       POSTURE BROKEN, STAGGERED, WARD BROKEN, SHATTER, SEALED ...) and every damage number always show.
(function () {
  'use strict';
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndE6') || z('fndS6');
  const M = window.FNDE6 = { v: 'fndE6a', on: !off, k: {}, n: {}, err: [], held: [], mk: null };
  for (const k of ['tip', 'ban', 'word']) M.k[k] = !off && !z('fndE6' + k);
  M.st = () => ({ on: M.on, k: Object.assign({}, M.k), n: Object.assign({}, M.n), err: M.err.slice(), held: M.held.slice(), mk: M.mk && M.mk.txt, boss: bossUp() });
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + String(e && e.message || e)); };
  const poll = (fn, d0) => { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail('poll', e); ok = true; } if (!ok && ++n < 600) setTimeout(go, 100); }; setTimeout(go, d0 || 400); };
  function bossUp() {
    try {
      if (typeof G === 'undefined' || G.state !== 'play' || (window.RUN && RUN.hub)) return false;
      const FL = window.M20 && M20.FL;
      if (FL && FL.cur) { const b = FL.boss; return !!(b && b.alive && !b.hidden && (b.awake || b.state !== 'idle')); }
      const b = G.boss; return !!(b && b.alive && !b.hidden && b.awake);
    } catch (e) { return false; }
  }
  M.bossUp = bossUp;
  // ---------- tip ----------
  let lastKey = '';
  function tipStep() {
    if (!window.TIPS) return;
    const key = (window.RUN ? RUN.stage + ':' : '') + ((window.M20 && M20.FL && M20.FL.cur) || '');
    if (bossUp()) {
      const c = TIPS.cur;
      if (c && !c.out && (TIPS.t || 0) < 0.6) { if (!M.held.includes(c.id)) M.held.push(c.id); try { TIPS.seen[c.id] = 0; } catch (e) { } TIPS.cur = null; cnt('tipHeld'); }
      if (TIPS.q && TIPS.q.length) { while (TIPS.q.length) { const id = TIPS.q.shift(); if (!M.held.includes(id)) M.held.push(id); } cnt('tipQHeld'); }
    } else if (M.held.length && !TIPS.cur) {
      for (let i = M.held.length - 1; i >= 0; i--) { const id = M.held[i]; if (!TIPS.seen[id] && TIPS.q.indexOf(id) < 0) TIPS.q.unshift(id); }
      M.held.length = 0; cnt('tipBack');
    }
    lastKey = key;
  }
  if (M.k.tip) {
    poll(() => {
      if (typeof frameInner !== 'function' || !window.TIPS) return false;
      const _fi = frameInner;
      frameInner = function () { try { tipStep(); } catch (e) { fail('tip', e); } return _fi.apply(this, arguments); };
      for (const k of Object.keys(_fi)) try { frameInner[k] = _fi[k]; } catch (e) { }
      return true;
    }, 1800);
    poll(() => { if (!window.M8DRAW) return false; M8DRAW.unshift(function () { try { tipStep(); } catch (e) { } return false; }); return true; }, 1900);
  }
  // ---------- ban ----------
  const COMBOW = { CHAIN: 1, BRUTAL: 1, MERCILESS: 1 };
  if (M.k.ban) {
    poll(() => {
      if (typeof killEnemy !== 'function' || !window.M11 || !M11.MK) return false;
      const _ke = killEnemy;
      killEnemy = function () {
        const b0 = M11.MK.banner; const r = _ke.apply(this, arguments);
        try { const b = M11.MK.banner; if (b && b !== b0) { M.mk = { txt: b.txt, n: b.n, t0: G.time || 0 }; M11.MK.banner = null; cnt('banMerged'); } } catch (e) { fail('ban', e); }
        return r;
      };
      for (const k of Object.keys(_ke)) try { killEnemy[k] = _ke[k]; } catch (e) { }
      return true;
    }, 2600);
    poll(() => {
      if (typeof drawHUD !== 'function' || typeof text !== 'function') return false;
      const _dh = drawHUD;
      const w = function (ctx) {
        const mk = M.mk, live = mk && G.state === 'play' && (G.time || 0) - mk.t0 < 1.5 && (G.time || 0) >= mk.t0;
        if (!live) { if (mk && (G.time || 0) - mk.t0 >= 1.5) M.mk = null; return _dh.apply(this, arguments); }
        const _t = text; let shown = false;
        window.text = text = function (c, str, x, y, col, al, sc) { if (COMBOW[str] === 1) { shown = true; return _t.call(this, c, mk.txt, x, y, '#ffd060', al, sc); } return _t.apply(this, arguments); };
        let r; try { r = _dh.apply(this, arguments); } finally { window.text = text = _t; }
        try {
          if (!shown) {
            const cy = (window.M51 && M51.comboY) ? M51.comboY(1) : 52;
            ctx.save(); ctx.globalAlpha = Math.min(1, (1.5 - ((G.time || 0) - mk.t0)) * 3);
            text(ctx, mk.txt, W - 10, cy + 11, '#ffd060', 'right'); ctx.restore();
          }
        } catch (e) { fail('banDraw', e); }
        return r;
      };
      for (const k of Object.keys(_dh)) try { w[k] = _dh[k]; } catch (e) { }
      drawHUD = w; return true;
    }, 2700);
  }
  // ---------- word ----------
  const KEEP = /EXECUTE|RIPOSTE|PARRY|POSTURE|STAGGER|BROKEN|SHATTER|SEALED|STUCK|TOO WEAK|TIME BREAKS|HEDGE|BRIAR|TOLL|SILVER|VOID CRIT|QUICKDRAW/;
  const isWord = d => { const s = String(d && d.txt || ''); return s && !/^[+-]?\d+$/.test(s) && !/^\+\d+ HP$/.test(s); };
  if (M.k.word) poll(() => {
    if (typeof dmgNum !== 'function' || (window.FNDQ5 && FNDQ5.on && FNDQ5.k.num && !/trim\(\)/.test(String(dmgNum)) && (M._w = (M._w || 0) + 1) < 60)) return false;
    const _d = dmgNum;
    dmgNum = function () {
      const n0 = G.dmgNums ? G.dmgNums.length : 0; const r = _d.apply(this, arguments);
      try {
        const A = G.dmgNums; if (!A || A.length <= n0) return r;
        const d = A[A.length - 1]; if (!isWord(d) || KEEP.test(String(d.txt))) return r;
        let k = 0; for (let i = 0; i < A.length - 1; i++) { const o = A[i]; if (isWord(o) && !KEEP.test(String(o.txt)) && (o.t || 0) < 0.7) k++; }
        if (k >= 2) { A.pop(); cnt('wordTrim'); }
      } catch (e) { fail('word', e); }
      return r;
    };
    for (const k of Object.keys(_d)) try { dmgNum[k] = _d[k]; } catch (e) { }
    return true;
  }, 1200);
})();
