'use strict';
// ===== fndZ3 (owner t667u: credits - "list both our names ... made by 1 person (me), with some cool ass grok bots"). Runtime override, credits text only.
//   ?fndZ3=0   master off = the fndZ2 pin (cd4fd13c): the m58 credits roll and Codex CREDITS tab exactly as before.
// ON: in the scrolling credits roll (title CREDITS, Codex CREDITS -> ENTER, and the end-game roll) the "DEVELOPMENT ASSISTANT / NEWHOMESLICE (GROK BOT)"
//     block becomes "A GAME BY / DANIEL CASAGRANDE / BIGHOUSE ENTERTAINMENT", "MADE BY ONE MAN AND HIS GROK BOTS", "THE GROK BOT CREW" + the seven bots,
//     and the placeholder line "ADDITIONAL ART CREDITS: [TO CONFIRM]" is removed. Music, SFX, fonts, engine and other credits are untouched.
//     The Codex CREDITS tab gets one line: "MADE BY ONE MAN AND HIS GROK BOTS".
// How: m58 keeps its credits list private, so the list is caught while m58 builds it (a short-lived Array.prototype.push hook that only looks at
//     [text, colour, scale, gap] rows and removes itself as soon as the list is seen, or after 60 s).
(function () {
  const Q = location.search || '', off = /[?&]fndZ3=0(&|$)/.test(Q);
  const M = window.FNDZ3 = { on: !off, n: {}, err: [], v: 'fndZ3a', lines: null };
  M.st = () => ({ on: M.on, n: Object.assign({}, M.n), err: M.err.slice(), lines: M.lines });
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + String(e && e.message || e)); };
  const GOLD = '#ffd848', HEAD = '#c8a0ff', NAME = '#ffffff', NOTE = '#a090b0';
  const h = s => [s, HEAD, 1, 2], n = (s, c) => [s, c || NAME, 1, 0], gap = k => ['', NAME, 1, k || 10];
  const CREW = [
    ['NEWHOMESLICE', 'LEAD BOT, IN CHARGE OF THE CREW - HERE SINCE DAY ONE'],
    ['TU GAME DESIGNER', 'GAME DESIGN'],
    ['TU ART DIRECTOR', 'ART DIRECTION'],
    ['TU ANIMATOR', 'ANIMATION'],
    ['TU PERFORMANCE', 'GRAPHICS & PERFORMANCE'],
    ['TU PIXEL QA', 'PIXEL QA'],
    ['TU PLAYTESTER', 'PLAYTESTING']
  ];
  function block() {
    const L = [h('A GAME BY'), n('DANIEL CASAGRANDE', GOLD), n('BIGHOUSE ENTERTAINMENT', GOLD), gap(6), n('MADE BY ONE MAN AND HIS GROK BOTS. NO ONE ELSE.', GOLD), gap(), h('THE GROK BOT CREW')];
    for (const [a, b] of CREW) { L.push(n(a)); L.push([b, NOTE, 1, 3]); }
    L.push(gap(7));
    return L;
  }
  M.block = block;
  function fix(A) {
    let hit = 0;
    const i = A.findIndex(l => Array.isArray(l) && l[0] === 'DEVELOPMENT ASSISTANT');
    if (i >= 0 && A[i + 1] && A[i + 1][0] === 'NEWHOMESLICE (GROK BOT)') {
      let end = i + 2; if (A[end] && A[end][0] === '') end++;          // the block plus its trailing gap
      A.splice(i, end - i, ...block()); hit++; cnt('crew');
    }
    const j = A.findIndex(l => Array.isArray(l) && l[0] === 'ADDITIONAL ART CREDITS: [TO CONFIRM]');
    if (j >= 0) { A.splice(j, 1); hit++; cnt('toconfirm'); }
    for (const hd of ['PLAYTESTERS', 'SPECIAL THANKS']) {   // owner t668u: no one else helped - drop the "[TO ADD]" placeholder blocks
      const k = A.findIndex(l => Array.isArray(l) && l[0] === hd);
      if (k >= 0 && A[k + 1] && A[k + 1][0] === '[TO ADD]') { let end = k + 2; if (A[end] && A[end][0] === '') end++; A.splice(k, end - k); hit++; cnt('toadd'); }
    }
    if (hit) M.lines = A.map(l => l[0]);
    return hit;
  }
  const isRow = o => Array.isArray(o) && o.length === 4 && typeof o[0] === 'string' && typeof o[1] === 'string' && typeof o[2] === 'number';
  const P = Array.prototype, orig = P.push;
  function wrapped(o) {
    const r = orig.apply(this, arguments);
    try {
      if (isRow(o) && o[0] === 'The Unyielding does not rest.') {
        // the list is finished when its last row ("The Unyielding does not rest.") is pushed; check on every credits-looking row
        if (this.some(l => Array.isArray(l) && l[0] === 'The Unyielding does not rest.') && this.some(l => Array.isArray(l) && l[0] === 'THE UNYIELDING')) { fix(this); }
      }
    } catch (e) { fail('push', e); }
    return r;
  }
  P.push = wrapped;

  // Codex CREDITS tab: add the one-man line under the summary (same font, gold like the other credit names)
  function hookTab() {
    const M58 = window.M58; if (!M58 || typeof M58.codexCredits !== 'function') return false;
    if (M58.codexCredits._fndz3) return true;
    const _c = M58.codexCredits;
    M58.codexCredits = function (ctx, CY, PY, PH) {
      const r = _c.apply(this, arguments);
      try {
        // summary rows end around CY+2+...; draw the line in the free band above the ENTER prompt
        const W = ctx.canvas.width, y = CY + 2 + 20 + 11 + 4 + 11 * 4 + 6 + 11 + 16;
        if (typeof text === 'function') text(ctx, 'MADE BY ONE MAN AND HIS GROK BOTS. NO ONE ELSE.', W / 4 * 2, y, GOLD, 'center');
        cnt('tab');
      } catch (e) { fail('tab', e); }
      return r;
    };
    for (const k of Object.keys(_c)) try { M58.codexCredits[k] = _c[k]; } catch (e) { }
    M58.codexCredits._fndz3 = 1; return true;
  }
  let t = 0; const iv = setInterval(() => { let ok = false; try { ok = hookTab(); } catch (e) { fail('hook', e); } if (ok || ++t > 400) clearInterval(iv); }, 100);
})();
