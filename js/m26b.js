// ===== m26b: controller-after-reopen fix + sealed descent chains (status only; the fixes live where the bugs were) =====
//   ?m26pad=0    m21x.js  : on some page loads a later script re-wrapped pollPad and m21x's pad hook got installed twice.
//                           The two copies kept re-arming each other's "menu just closed" lock every frame, so in play
//                           every button and the look stick were ignored (the move stick still worked). An inner copy
//                           now passes straight through. Bindings / tu_pad are never touched.
//   ?m26chain=0  m20m.js  : chains + lock across a sealed descent were pushed 99 tiles away (no wall next to the arch),
//                           so they never drew. Free-standing chains now stay in the arch and face you. Draw-only.
//   ?m26b=0      both off.
(function () {
  const q = location.search, off = /[?&]m26b=0(&|$)/.test(q);
  const k = n => !off && !new RegExp('[?&]m26' + n + '=0(&|$)').test(q);
  window.M26B = { on: !off, k: { pad: k('pad'), chain: k('chain') },
    st: () => ({ on: !off, k: M26B.k, padpass: window.M21X && M21X.n && M21X.n.padpass || 0, padlock: window.M21X && M21X.n && M21X.n.lock || 0, chainfree: window.M20M && M20M.n && M20M.n.free || 0, build: typeof BUILD !== 'undefined' ? BUILD : '' }) };
})();
