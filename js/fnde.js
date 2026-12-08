// ===== fndE (slice E): text + layout fixes from the a15b124 rescore (TU Playtester 7.5/10).
// Master ?fndE=0 = the fndD pin (a15b124): this file does nothing (exp01.js has its own fndE sub-flags, all behind the same master).
//   ?fndEfont=0   the condensed 6px font's w / W / m / u / v / V are redrawn (the auto-condensing made w look like v: "Tuo", "vall", "vave"); and any text drawn below 1x
//                 (the 0.7 / 0.72 / 0.8 sizes used by labels) goes through the condensed font instead of a blurry sub-pixel downscale
//   ?fndEnum=1    (DEFAULT OFF in this build) floating BLOCKED / status words (BLEED, BLOODTHIRSTY, HASTED...) near the crosshair get their own side lanes, away from the damage numbers
//   ?fndEban=0    (exp01.js) room banner: fixed slot right of the build list, fixed size, cached wrap; waits while an area banner is up; floating duplicate label hidden while it is up
//   ?fndEq=0      area banner up -> the DOUBLE / QUAD KILL banner drops below it instead of stacking
//   ?fndEtips=0   plainer tips: bell room (low / middle / high), rising bone islands (which one is up)
//   ?fndEmap=0 ?fndEtoast=0 ?fndEesc=0 ?fndExr=0 (exp01.js) bigger pulsing minimap diamonds / side-passage toast as soon as it is near / second Esc after a skipped story card / ?exproom re-applied after a rebuild
// No level data, foes, boss, HP, weapons or menu layout are touched.
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndE');
  const M = window.FNDE = { on: !off, k: {}, n: {}, err: [], v: 'fndEa' };
  const o1 = k => new RegExp('[?&]' + k + '=1(&|$)').test(Q);
  for (const k of ['font', 'num', 'q', 'tips']) M.k[k] = !off && !z('fndE' + k);
  M.k.num = !off && o1('fndEnum');   // fndE publish: combat-text lanes DEFAULT OFF (probe: lanes stack BLOODTHIRSTY/HASTED on one slot, BLEED not moved, fndB BLOCKED pop not covered). ?fndEnum=1 turns them on.
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + String(e && e.message || e)); };
  const poll = (fn, n0) => { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail('poll', e); ok = true; } if (!ok && ++n < (n0 || 600)) setTimeout(go, 100); }; setTimeout(go, 500); };

  // ---------- 1. glyphs ----------
  const G5 = {   // 5 columns, rows 0..7 (lowercase sits on rows 2-6, capitals on rows 0-6)
    w: [null, null, '#...#', '#...#', '#.#.#', '#.#.#', '.#.#.', null],
    m: [null, null, '##.#.', '#.#.#', '#.#.#', '#.#.#', '#.#.#', null],
    u: [null, null, '#...#', '#...#', '#...#', '#...#', '.###.', null],
    v: [null, null, '#...#', '#...#', '#...#', '.#.#.', '..#..', null],
    W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '#.#.#', '.#.#.', null],
    V: ['#...#', '#...#', '#...#', '#...#', '.#.#.', '.#.#.', '..#..', null],
  };
  function patchFont() {
    if (!M.k.font) return true;
    if (typeof tfCondensed !== 'function' || typeof Engine === 'undefined' || !Engine.imgs || !Engine.imgs.font8) return false;
    const a = tfCondensed(), cx = a.getContext('2d');
    for (const ch in G5) {
      const k = ch.charCodeAt(0) - 32; cx.clearRect(k * 6, 0, 6, 8); cx.fillStyle = '#fff';
      G5[ch].forEach((row, y) => { if (row) for (let i = 0; i < 5; i++) if (row[i] === '#') cx.fillRect(k * 6 + i, y, 1, 1); });
    }
    try { TF_COND.tint = {}; } catch (e) { }
    try { if (typeof TXC !== 'undefined' && TXC.m) TXC.m.clear(); } catch (e) { }
    M.fontPatched = 1; cnt('fontPatch'); return true;
  }
  poll(patchFont);
  // sub-1x text (labels at 0.7 / 0.72 / 0.8): the engine downscales the 8px glyphs by a fraction, which smears w / m / v. Use the condensed font (same glyphs, 6px advance).
  poll(() => {
    if (!M.k.font) return true; if (typeof text !== 'function' || typeof tfDrawCond !== 'function') return false; if (text._fndE) return true;
    const _t = text;
    text = function (ctx, str, x, y, col, align, sc, shadow) {
      try {
        if (sc > 0 && sc < 1 && M.fontPatched && !window.TF_off) {
          let s = String(str); if (window.TXHOOK) s = TXHOOK(s);
          const w = s.length * 6, px = align === 'center' ? Math.round(x - w / 2) : align === 'right' ? Math.round(x - w) : Math.round(x);
          tfDrawCond(ctx, s, px, Math.round(y), col || '#fff', shadow === undefined ? '#1a0612' : shadow); cnt('subOne'); return w;
        }
      } catch (e) { fail('text', e); }
      return _t.apply(this, arguments);
    };
    text._fndE = 1; try { Object.assign(text, _t); } catch (e) { } text._fndE = 1; return true;
  });

  // ---------- 2. combat text lanes ----------
  const CX = () => (typeof W !== 'undefined' ? W : 480) / 2;
  const STATUS = /^(BLEED|BLEEDING|BLOODTHIRSTY|HASTED|HASTE|POISONED|POISON|BURNING|BURN|FROZEN|CURSED|SLOWED|STUNNED|WEAKENED|MARKED|ENRAGED|WARDED)\b/;
  function lane(d, pr) {
    const t = String(d.txt || ''), cx = CX();
    if (Math.abs(pr.x - cx) > 96 || pr.y < 60 || pr.y > 200) return;               // only what is piling up around the crosshair
    const h = (t.length * 7 + (t.charCodeAt(0) | 0)) % 3;
    if (/^BLOCK/i.test(t)) { pr.x = cx + 78; pr.y = 118 + h * 9; cnt('laneBlock'); }
    else if (STATUS.test(t)) { pr.x = cx - 78; pr.y = 112 + h * 9; cnt('laneStatus'); }
  }
  poll(() => {
    if (!M.k.num) return true; if (!window.M64H || typeof M64H.dn !== 'function') return false; if (M64H.dn._fndE) return true;
    const _dn = M64H.dn;
    M64H.dn = function (d, pr) { const r = _dn.apply(this, arguments); try { lane(d, pr); } catch (e) { fail('lane', e); } return r; };
    M64H.dn._fndE = 1; return true;
  }, 900);
  // area banner (PENDULUM NAVE, etc.) up -> the multi-kill banner goes under it
  poll(() => {
    if (!M.k.q) return true; if (!window.M61 || typeof M61.banY !== 'function') return false; if (M61.banY._fndE) return true;
    const _b = M61.banY;
    M61.banY = function (b, sc) { let y = _b.apply(this, arguments); try { if (G.bigText && !G.bigText.img && y < 134) { y = 134; if (b) b.m61y = y; cnt('qBan'); } } catch (e) { } return y; };
    M61.banY._fndE = 1; return true;
  }, 900);

  // ---------- 3. plainer tips ----------
  poll(() => {
    if (!M.k.tips) return true; const E = window.EXP01; if (!E || !E.T2) return false; const T = E.T2;
    try {
      if (T.order && T.order.bell) { T.order.bell[0] = 'Three bells hang at different heights.'; T.order.bell[1] = 'Whip the LOW bell, then the MIDDLE one, then the HIGH one.'; }
      if (T.wrong && T.wrong.bell) { T.wrong.bell[0] = 'Clang. Wrong order.'; T.wrong.bell[1] = 'Start again. LOW bell, then MIDDLE, then HIGH.'; }
      if (T.hop && T.hop.rise) { T.hop.rise[0] = 'Bone islands in a blood pool.'; T.hop.rise[1] = 'They sink one by one. Jump onto the island that is UP. Wait for the next one to rise.'; }
      cnt('tips');
    } catch (e) { fail('tips', e); }
    return true;
  });
})();
