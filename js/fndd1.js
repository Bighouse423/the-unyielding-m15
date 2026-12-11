// ===== fndD1: playtest debug fixes (owner pt683u: "DO A FULL PLAYTEST, DEBUG AND SCORE NOW"). Display only: no gameplay, balance, menu or story changes.
// num : damage numbers that m64h's screen clamp pinned to the bottom band (m64h pins numbers near the bottom edge, and fndG's lane() pins them to exactly H-52)
//       piled onto one row and overlapped ("36 3636 36 366"). Pinned numbers now take free slots on 3 rows without overlapping; extras
//       in the same frame are skipped (they are hits on the same close foes, already shown). Kill: ?fndD1num=0
// hub : the Chapel 'new spirit' arrival card (m20npc) sat right on the rose window and had double spaces around the dash.
//       Same words; the dash spacing is now single and the card is drawn higher, on the dark wall. Kill: ?fndD1hub=0
// Master: ?fndD1=0 (= fndB1).
(function () {
  const Q = new URLSearchParams(location.search), f = (k, d) => { const v = Q.get(k); return v === null ? d : v !== '0'; };
  const ON = f('fndD1', true);
  const M = window.FNDD1 = { on: ON, k: { num: ON && f('fndD1num', true), hub: ON && f('fndD1hub', true) }, n: {}, err: [] };
  if (!ON) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (w, e) => { if (M.err.length < 20) M.err.push(w + ': ' + (e && e.message || e)); };
  function poll(fn, tries) { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail('poll', e); } if (!ok && ++n < (tries || 200)) setTimeout(go, 50); }; go(); }
  let FR = 0; (function tick() { FR++; requestAnimationFrame(tick); })();
  // ---------- num ----------
  if (M.k.num) {
    let fr = -1, used = [];
    const wrap = () => {
      if (!window.M64H || typeof M64H.dn !== 'function') return false;
      if (M64H.dn._fndD1) return true;
      const _dn = M64H.dn;
      M64H.dn = function (d, pr, sc) {
        const r = _dn.apply(this, arguments);
        try {
          if (!pr || !d) return r;
          const h = typeof H === 'number' ? H : 270, w = typeof W === 'number' ? W : 480, pin = h - 52;   // fndG lane() pins the bottom band to H-52
          if (pr.y < pin - 0.5) return r;
          if (fr !== FR) { fr = FR; used = []; }
          const bs = sc || 1, hw = String(d.txt).length * 4 * bs + 2, rh = 8 * bs + 2, free = (x, y) => !used.some(u => Math.abs(u.y - y) < (u.rh + rh) / 2 && Math.abs(u.x - x) < u.hw + hw);
          for (let row = 0; row < 3; row++) {
            const y = pin - row * rh;
            for (const dx of [0, -1, 1, -2, 2]) {
              const x = pr.x + dx * (hw * 2 + 2); if (x < hw + 2 || x > w - hw - 2) continue;
              if (free(x, y)) { if (row || dx) cnt(row ? 'slot' : 'slide'); pr.x = x; pr.y = y; used.push({ x, y, hw, rh }); return r; }
            }
          }
          pr.y = -999; cnt('drop');
        } catch (e) { fail('num', e); }
        return r;
      };
      M64H.dn._fndD1 = 1; for (const k of Object.keys(_dn)) if (!(k in M64H.dn)) M64H.dn[k] = _dn[k]; cnt('wrap'); return true;
    };
    // stay the outermost wrapper (fndC/fndE/fndG wrap M64H.dn from their own polls)
    setInterval(() => { try { wrap(); } catch (e) { fail('wrap', e); } }, 500); poll(wrap);
  }
  // ---------- hub ----------
  if (M.k.hub) poll(() => {
    if (typeof text !== 'function') return false; if (text._fndD1) return true;
    const _t = text; let last = null, card = null; const DY = -54;
    text = function (ctx, str, x, y) {
      try {
        const B = G.bigText;
        if (B !== last) { last = B; card = null; if (B && !B.img && typeof B.t2 === 'string' && / a new spirit in the Chapel$/.test(B.t2) && RUN && RUN.hub) { B.t2 = B.t2.replace(/ {2,}- {2,}/, ' - '); card = B; cnt('hub'); } }
        if (card && G.bigText === card && (str === card.t1 || str === card.t2)) { const a = Array.prototype.slice.call(arguments); a[3] = y + DY; return _t.apply(this, a); }
      } catch (e) { fail('hub', e); }
      return _t.apply(this, arguments);
    };
    for (const k of Object.keys(_t)) text[k] = _t[k];
    text._fndD1 = 1; return true;
  });
})();
