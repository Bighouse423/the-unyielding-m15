'use strict';
// ===== fndZ (owner t666u: "there is lore in stage 2 where its something about a coffin and one is a lot older, but it doesnt make sense because there is
//        only 1 coffin there. fix that. do a full playtest, look for stuff like that, and anything else that would make the game even better")
//   ?fndZ=0       master off = the fndY pin (c2ad2d79): nothing below runs
//   ?fndZgrave=0  A QUIET CHAPEL (fndV) gets no grave prop. The room was specced "a small lit chapel with a grave and a candle", but only the candle
//                 and a dim skull were drawn, so every chapel line ("two names on one grave", "a hunter's grave", "a name cut into the stone") pointed
//                 at nothing. Now: stage 2 -> one standing coffin (m34_coffin) behind the candle; every other stage -> a headstone (p_grave). Sprite only:
//                 no collision, no map cell, no RNG.
//   ?fndZlore=0   stage 2 chapel line kept as fndV wrote it. ON: "One coffin, two names. His was cut years after hers." /
//                 "He outlived her by a long time. He asked to lie with her." (same story, now clearly one coffin; fits the card width).
//   ?fndZcard=0   the chapel lore card prints over any toast that is up (the stage-2 "NEW: HOLD ATTACK TO CHARGE" tip box sits in the
//                 same place). ON: while the 7 s card is up, toasts are paused and hidden (their clock stops), then carry on where they were.
//   ?fndZansel=0  Ansel's lines kept as they were. ON: stage 2 quip "Spider's upstairs" -> "Spider's down the hall" (the Brood Mother is this floor's
//                 boss); stage 6 "Bells? Oh, you found them. Three! Lovely." and stage 9 "You found my candles and bells." only when it is true, other
//                 lines (same voice) when bells / candles are missing.
//   ?fndZtext=0   "1 upgrade left behind - they will not follow you." keeps "they"; ON: "it" for one upgrade.
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndZ');
  const M = window.FNDZ = { on: !off, k: {}, n: {}, err: [], v: 'fndZa' };
  const PARTS = ['grave', 'lore', 'card', 'ansel', 'text'];
  for (const k of PARTS) M.k[k] = !off && !z('fndZ' + k);
  M.st = () => ({ on: M.on, k: Object.assign({}, M.k), n: Object.assign({}, M.n), err: M.err.slice() });
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + String(e && e.message || e)); };
  const cp = (a, b) => { try { for (const k of Object.keys(a)) b[k] = a[k]; } catch (e) { } };
  const stg = () => (typeof RUN !== 'undefined' && RUN.on && !RUN.hub) ? RUN.stage : 0;
  const OLD2 = 'Two names on one grave. The second was cut later, by a worse hand.';
  const NEW2 = ['One coffin, two names. His was cut years after hers.', 'He outlived her by a long time. He asked to lie with her.'];
  function graves() {
    const V = typeof LEVEL !== 'undefined' && LEVEL && LEVEL.fndV; if (!V || !V.rooms) return;
    for (const r of V.rooms) {
      if (r.k !== 'chapel' || r.fndZ || !r.P || !r.spr) continue; r.fndZ = 1; const n = r.n || 4;
      if (stg() === 2) r.spr.unshift({ tex: 'm34_coffin', p: r.P(n / 2, n - 0.32), z: 0, w: 0.5, h: 1.12, dim: 1 });
      else r.spr.unshift({ tex: 'p_grave', p: r.P(n / 2, n - 0.35), z: 0, w: 0.5, h: 0.66, dim: 1 });
      cnt(stg() === 2 ? 'coffin' : 'headstone');
    }
  }
  const SP_OLD = "Spider's upstairs. I checked. Then I ran. I'm a ghost.", SP_NEW = "Spider's down the hall. I checked. Then I ran. I'm a ghost.";
  const B6 = 'Bells? Oh, you found them. Three! Lovely.', C9 = 'You found my candles and bells. Thank you, Dragomir.';
  const word = n => ['none', 'one', 'two', 'three'][n] || String(n);
  function ansel() {
    const X = window.EXP01; if (!X || !X.T || !X.T2) return;
    const q2 = X.T.quip2; if (q2) for (let i = 0; i < q2.length; i++) if (q2[i] === SP_OLD) { q2[i] = SP_NEW; cnt('spider'); }
    let E = null; try { E = X.ex ? X.ex() : RUN.exp; } catch (e) { } if (!E) return;
    const nb = Object.keys(E.bells || {}).length, nc = Object.keys(E.tokens || {}).length, A = X.T2.ansel;
    if (A && A[6]) { const w = nb >= 3 ? B6 : nb === 0 ? "Bells? None yet. They'll turn up. Probably." : 'Bells? You found ' + word(nb) + '. One more somewhere, I think.'; if (A[6][1] !== w) { A[6][1] = w; cnt('bells6'); } }
    if (A && A[9]) { const w = (nb >= 3 && nc >= 3) ? C9 : (nb + nc === 0) ? 'No candles, no bells. Still glad you came, Dragomir.' : 'You tried with my candles and bells. Thank you, Dragomir.'; if (A[9][1] !== w) { A[9][1] = w; cnt('cand9'); } }
  }
  if (M.k.text && typeof toast === 'function') {
    const _t0 = toast;
    toast = function (a, b) { try { if (typeof b === 'string' && /^1 upgrade left behind - they will not follow you\./.test(b)) { arguments[1] = b.replace('they will not', 'it will not'); cnt('upgrade1'); } } catch (e) { } return _t0.apply(this, arguments); };
    cp(_t0, toast);
  }
  function card() {
    const F = window.FNDV, C = F && F.card; if (!C) return;
    if (M.k.lore && C.a === OLD2) { C.a = NEW2[0]; C.b = NEW2[1]; cnt('lore2'); }
  }
  // while the lore card is up, toasts are paused and not drawn (their clock does not run), then carry on where they were
  const cardUp = () => { const C = window.FNDV && FNDV.card; return !!(C && G.state === 'play' && G.t - C.t0 >= 0 && G.t - C.t0 < C.dur); };
  if (M.k.card && typeof drawHUD === 'function') {
    const _dh = drawHUD;
    drawHUD = function () {
      let T = null;
      try { if (cardUp() && G.toasts && G.toasts.length) { T = G.toasts; G.toasts = []; cnt('toastPaused'); } } catch (e) { }
      try { return _dh.apply(this, arguments); }
      finally { if (T) { const add = G.toasts; G.toasts = T; for (const o of add) T.push(o); while (T.length > 3) T.shift(); } }
    };
    cp(_dh, drawHUD);
  } else if (M.k.card) fail('hook', 'no drawHUD');
  if (typeof updateEvents === 'function') {
    const _ue = updateEvents;
    updateEvents = function (dt) { const r = _ue.apply(this, arguments); try { if (M.k.grave) graves(); card(); if (M.k.ansel) ansel(); } catch (e) { fail('tick', e); } return r; };
    cp(_ue, updateEvents);
  } else fail('hook', 'no updateEvents');
})();
