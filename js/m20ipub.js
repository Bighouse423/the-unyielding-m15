// ===== m20m public (buddy) build only: a fresh save per pinned link =====
// Every pinned rawcdn.githack.com link shares ONE origin, so earlier links' localStorage (save, unlocks, "prologue seen") leaked
// into each new buddy build: no story at the start and unlocks already owned. This build keeps its save under its own prefix,
// so a new player (or an old one on a new link) starts clean and sees the prologue. Old saves are left untouched (additive).
// Kill switch: ?freshsave=0 (uses the shared keys again).
(function () {
  if (/[?&]freshsave=0/.test(location.search)) return;
  const Q = location.search;
  const tryOn = !/[?&](m21w|m21|try)=0/.test(Q) && (/[?&]tryall=1/.test(Q) || /[?&]try_(hitstop|style|buffer|assist|daily|mutators|ascension)=1/.test(Q));
  const all = (/[?&]m35uall=0(&|$)/.test(location.search) ? /[?&]unlockall=1/.test(Q) : /[?&#]unlockall(=(1|true|yes|on|all))?(?=[&#]|$)/i.test(location.search + location.hash)) && !/[?&]unlockall=0/.test(Q);   // m35: tolerant flag (t344u); ?m35uall=0 = old strict check
  const NS = tryOn ? (all ? 'tub_m36_try_all:' : 'tub_m36_try:') : (all ? 'tub_m36_all:' : 'tub_m36:');
  let ls = null; try { ls = window.localStorage; } catch (e) { return; }
  if (!ls) return;
  // m21y: carry controller + key/option settings (tu_pad, tu_settings) into this build's fresh save namespace.
  // Copies only when this namespace has none yet; the newest earlier build of the same kind wins. Additive: nothing is deleted.
  // Kill: ?setmig=0
  try { if (!/[?&]setmig=0/.test(location.search)) (function (ls, NS) {
    const flav = s => (/_try_all:$/.test(s) ? 'ta' : /_try:$/.test(s) ? 't' : /_all:$/.test(s) ? 'a' : 'p');
    const rank = b => { const m = /^m(\d+)([a-z]*)$/.exec(b) || []; let r = (+m[1] || 0) * 1e6; const L = m[2] || ''; for (let i = 0; i < 3; i++) r += (L.charCodeAt(i) - 96 > 0 ? L.charCodeAt(i) - 96 : 0) * Math.pow(27, 2 - i); return r; };
    const want = flav(NS), out = {};
    for (const key of ['tu_pad', 'tu_settings']) {
      if (Storage.prototype.getItem.call(ls, NS + key) != null) continue;
      let best = null, bs = -1;
      for (let i = 0; i < ls.length; i++) {
        const k = ls.key(i); const m = k && /^tub_(m\d+[a-z]*?)(_try_all|_try|_all)?:(tu_pad|tu_settings)$/.exec(k);
        if (!m || m[3] !== key || (m[1] + (m[2] || '') + ':') === NS.replace(/^tub_/, '')) continue;
        const sc = rank(m[1]) * 4 + (flav('x' + (m[2] || '') + ':') === want ? 3 : (m[2] ? 1 : 2));
        if (sc > bs) { bs = sc; best = k; }
      }
      let v = best ? Storage.prototype.getItem.call(ls, best) : null, from = best;
      if (v == null) { v = Storage.prototype.getItem.call(ls, key); from = v != null ? key : null; }
      if (v != null) { try { JSON.parse(v); Storage.prototype.setItem.call(ls, NS + key, v); out[key] = from; } catch (e) { } }
    }
    window.M21YMIG = { ns: NS, from: out };
  })(ls, NS); } catch (e) { }
  const P = Storage.prototype, g = P.getItem, s = P.setItem, r = P.removeItem;
  P.getItem = function (k) { return g.call(this, this === ls ? NS + k : k); };
  P.setItem = function (k, v) { return s.call(this, this === ls ? NS + k : k, v); };
  P.removeItem = function (k) { return r.call(this, this === ls ? NS + k : k); };
  window.M20IPUB = { ns: NS };
})();
