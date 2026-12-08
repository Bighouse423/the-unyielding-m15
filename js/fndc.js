// ===== fndC (slice C): room art + animation polish, one GD number fix. Master ?fndC=0 = the pin (5a3512c8): this file does nothing.
// Source: art-direction/exp04/review.md, anim/112e9e9/findings.md, qa/112e9e9/REPORT.md, dbg01 "left open". Pixel style only: no new look, no swing trails, no light discs. Level data, foes, boss, HP and secrets are never touched.
//   ?fndCpips=0   art D1  stage-9 plaque pips are hard pixel discs (no anti-aliased fringe); same colours / sockets / rim
//   ?fndCchain=0  art D4  stage-10 soul chains: link fills move from near-white to the violet-iron ramp (#B3A7D6 #968ABA #5A4F7B #393053), outline kept, the green glow is halved so it stops washing the links
//   ?fndCmosaic=0 art D5  stage-9 floor mosaic: three solid pixel inlay tiles in the window colours (current one gets a pulsing bright rim) instead of the additive white-ish glow
//   ?fndCnum=0    GD      the finisher's 9999 and its "+12 HP" no longer touch: the second number of a stack is moved past the first number's real width
//   ?fndCease=0   anim #1 sinking islands / planks ease in (slow start, same end point and timing) and rising ones ease out
//   ?fndCdust=0   anim #2 warn dust on a shaking island + a dust puff when a cycling island starts to sink (visual only)
//   ?fndCplank=0  anim #1 crumbling planks: a bigger dust burst + a small shake when the plank breaks
//   ?fndCorder=0  anim #3 order puzzles: tiny kick + 2-frame hit-stop on a right hit, a brief red flash on a wrong hit, green flash + gold sparks at the wall when solved
//   ?fndCgate=0   anim #4 run / dial gates: dust and a small shake when the gate has finished opening
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndC');
  const M = window.FNDC = { on: !off, k: {}, n: {}, err: [], v: 'fndCa' };
  for (const k of ['pips', 'chain', 'mosaic', 'num', 'ease', 'dust', 'plank', 'order', 'gate']) M.k[k] = !off && !z('fndC' + k);
  if (off) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + String(e && e.message || e)); };
  const cp = (a, b) => { try { Object.assign(b, a); } catch (e) { } };
  const poll = (fn, n0) => { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail('poll', e); ok = true; } if (!ok && ++n < (n0 || 600)) setTimeout(go, 100); }; setTimeout(go, 3500); };   // after exp01 / m64h have installed their own wraps and textures
  const S = () => { try { const E = (typeof LEVEL !== 'undefined') && LEVEL.exp01; if (!E || E.MW !== MW) return null; if (window.M20 && M20.FL && M20.FL.cur) return null; return E; } catch (e) { return null; } };

  // ---------- art helpers ----------
  function setTex(name, draw, w, h) {   // repaint an existing texture IN PLACE (same size), so every cache that holds it stays valid
    const T = Engine.tex[name], im = Engine.imgs[name]; if (!T || !im || im.width !== w || im.height !== h) return false;
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x);
    const dd = x.getImageData(0, 0, w, h); T.d.set(new Uint32Array(dd.data.buffer)); try { im.getContext('2d').putImageData(dd, 0, 0); } catch (e) { } return true;
  }
  function newTex(name, w, h, draw) {
    if (Engine.tex[name]) return; const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x);
    Engine.imgs[name] = c; const dd = x.getImageData(0, 0, w, h); Engine.tex[name] = { w, h, d: new Uint32Array(dd.data.buffer) };
  }
  const PC = [['#7a0a14', '#e81e30', '#ff5560', '#ffc0c4'], ['#0a1e70', '#2456e6', '#5586ff', '#c0d8ff'], ['#7a5608', '#d8a010', '#ffd02e', '#fff4b0']];   // exp01's own pip ramps

  // ---------- 1. plaque pips: hard pixel discs ----------
  poll(() => {
    if (!M.k.pips) return true; if (typeof Engine === 'undefined' || !Engine.tex || !Engine.tex.ex_plq012) return false;
    [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]].forEach(pm => setTex('ex_plq' + pm.join(''), x => {
      const R = (c, a, b, w, h) => { x.fillStyle = c; x.fillRect(a, b, w, h); };
      R('#1a1420', 0, 0, 40, 18); R('#8a7ea0', 1, 1, 38, 16); R('#4a4258', 2, 2, 36, 14); R('#5e5470', 2, 2, 36, 1);
      R('#c8aa5a', 0, 0, 40, 1); R('#c8aa5a', 0, 17, 40, 1); R('#c8aa5a', 0, 0, 1, 18); R('#c8aa5a', 39, 0, 1, 18);
      pm.forEach((c, k) => { const cx = [8, 20, 32][k], cy = 9, col = PC[c]; R('#100c16', cx - 5, 3, 10, 12);
        const disc = (r, cc) => { x.fillStyle = cc; for (let py = cy - 6; py <= cy + 6; py++) for (let qx = cx - 6; qx <= cx + 6; qx++) { const dx = qx + 0.5 - cx, dy = py + 0.5 - cy; if (dx * dx + dy * dy <= r * r) x.fillRect(qx, py, 1, 1); } };
        disc(4.6, '#07050a'); disc(4.0, col[0]); disc(3.2, col[1]); disc(2.2, col[2]);
        R(col[3], cx - 2, cy - 3, 2, 1); R(col[3], cx - 3, cy - 2, 1, 1); });
    }, 40, 18)); cnt('pips'); return true;
  });

  // ---------- 2. soul chains: violet-iron links ----------
  poll(() => {
    if (!M.k.chain) return true; if (typeof Engine === 'undefined' || !Engine.tex || !Engine.tex.ex_chain) return false;
    setTex('ex_chain', x => { for (let k = 0; k < 8; k++) { const y = k * 5 + 1, odd = k % 2;
        if (odd) { x.fillStyle = '#0c0c12'; x.fillRect(3, y, 4, 5); x.fillStyle = '#968ABA'; x.fillRect(4, y + 1, 2, 3); x.fillStyle = '#5A4F7B'; x.fillRect(4, y + 3, 2, 1); }
        else { x.fillStyle = '#0c0c12'; x.fillRect(1, y, 8, 5); x.fillStyle = '#B3A7D6'; x.fillRect(2, y + 1, 6, 3); x.fillStyle = '#5A4F7B'; x.fillRect(2, y + 3, 6, 1); x.fillStyle = '#393053'; x.fillRect(2, y + 3, 1, 1); x.fillRect(7, y + 3, 1, 1); x.fillStyle = '#0c0c12'; x.fillRect(4, y + 2, 2, 1); } }
      x.fillStyle = '#7dffb0'; x.fillRect(4, 41, 2, 3); }, 10, 44); cnt('chain'); return true;
  });

  // ---------- 2b/3. sprite pass: chain glow halved, floor mosaic as solid inlay tiles ----------
  function tilesReady() {
    if (M._tiles) return true; if (typeof Engine === 'undefined' || !Engine.tex) return false;
    for (let c = 0; c < 3; c++) {
      const col = PC[c];
      for (const v of ['n', 'b', 'd']) newTex('ex_fct' + c + v, 16, 6, x => {
        const R = (cc, a, b, w, h) => { x.fillStyle = cc; x.fillRect(a, b, w, h); };
        R(v === 'b' ? '#fff4c0' : '#0c0a10', 0, 0, 16, 6);   // outline (bright while it is the current step)
        R(v === 'd' ? col[0] : col[1], 1, 1, 14, 4); R(v === 'd' ? '#1a1420' : col[2], 2, 1, 12, 1); R(v === 'd' ? col[0] : col[0], 1, 4, 14, 1);
        R('#0c0a10', 0, 0, 1, 1); R('#0c0a10', 15, 0, 1, 1); R('#0c0a10', 0, 5, 1, 1); R('#0c0a10', 15, 5, 1, 1); });
    }
    M._tiles = 1; return true;
  }
  poll(() => {
    if (typeof collectSprites !== 'function') return false;
    const _cs = collectSprites;
    collectSprites = function (cam) {
      const S0 = _cs.apply(this, arguments);
      try {
        const E = S(); if (!E || E.st < 3 || (G.state !== 'play' && G.state !== 'pick') || !E.order) return S0;
        const O = E.order;
        if (M.k.chain && O.kind === 'chain' && !O.solved) for (const s of S0) if (s && s.tex === 'glow_w' && s.tint && s.tint[0] === 110 && s.tint[1] === 255 && s.tint[2] === 160) { if (!s.fndC) { s.alpha = (s.alpha || 0) * 0.5; s.fndC = 1; } }
        if (M.k.mosaic && O.kind === 'glass' && O.mosaic && !O.solved && tilesReady()) {
          const t = G.t || 0;
          O.mosaic.forEach((m, k) => {
            for (let i = S0.length - 1; i >= 0; i--) { const s = S0[i]; if (s && s.tex === 'glow_w' && s.add && s.z < 0.06 && Math.abs(s.x - m[0]) < 1e-6 && Math.abs(s.y - m[1]) < 1e-6 && !s.fndC) { s.alpha = (s.alpha || 0) * 0.4; s.fndC = 1; } }
            const c = O.seq[k], cur = k === O.got, past = k < O.got, v = past ? 'd' : (cur && Math.sin(t * 4) > 0) ? 'b' : 'n';
            S0.push({ tex: 'ex_fct' + c + v, x: m[0], y: m[1], z: 0.02, w: 0.56, h: 0.14, lit: false, glow: cur ? 0.6 : past ? 0.1 : 0.35 }); cnt('mosaicTile');
          });
        }
      } catch (e) { fail('sprites', e); }
      return S0;
    }; cp(_cs, collectSprites); return true;
  });

  // ---------- 4. 9999 / +12 HP numbers: second slot clears the first number's real width ----------
  poll(() => {
    if (!M.k.num) return true; if (!window.M64H || typeof M64H.dn !== 'function') return false;
    const _dn = M64H.dn;
    M64H.dn = function (d, pr, sc) {
      try {
        if (pr && d && (d.m64hk || 0) % 6 === 1 && !d.fndCw) {   // slot 1 sits right of slot 0: push it past slot 0's half width
          const L = G.dmgNums, i0 = L.indexOf(d); let ow = 0;
          for (let i = i0 - 1; i >= 0; i--) { const o = L[i]; if (o && o.m64hk === 0 && Math.abs(o.x - d.x) < 0.7 && Math.abs(o.y - d.y) < 0.7 && Math.abs(o.z - d.z) < 1.2) { ow = String(o.txt).length * 8 * (o.big ? 2 : 1) / 2; break; } }
          // m64h already shifts slot 1 by (own half width + 3); it needs (first half width + own half width + 3)
          d.fndCw = ow; if (ow) cnt('numGap');
        }
        if (pr && d && d.fndCw) pr.x += d.fndCw + 2;
      } catch (e) { fail('num', e); }
      return _dn.apply(this, arguments);
    }; cp(_dn, M64H.dn); return true;
  });

  // ---------- 5-9. room animation (tick, after exp01's own tick has set the heights) ----------
  const near = (x, y, r) => Math.hypot(x - P.x, y - P.y) < r;
  const ez = u => u * u, eo = u => (1 - u) * (1 - u);
  function tickC(dt) {
    const E = S(); if (!E || E.st < 3 || G.state !== 'play' || G.paused) return;
    const t = G.time || 0;
    for (const lid of (E.lids || [])) {
      const st = lid.st, prev = lid.fndCs; lid.fndCs = st;
      if (st === 'sink' && M.k.ease && lid.t < 0.35) { FH[lid.i] = -1.2 * ez(Math.min(1, lid.t / 0.35)); cnt('easeSink'); }
      else if (st === 'rise' && M.k.ease && FH[lid.i] > -1.19) { const u = Math.min(1, lid.t / (lid.cyc ? 0.4 : 0.5)); FH[lid.i] = -1.2 * eo(u); cnt('easeRise'); }
      if (M.k.dust && st === 'warn' && near(lid.x + 0.5, lid.y + 0.5, 8)) { lid.fndCd = (lid.fndCd || 0) - dt; if (lid.fndCd <= 0) { lid.fndCd = 0.2; dust(lid.x + 0.5, lid.y + 0.5, 0, 2); cnt('warnDust'); } }
      if (prev !== undefined && prev !== st && st === 'sink' && near(lid.x + 0.5, lid.y + 0.5, 9)) {
        if (lid.cyc) { if (M.k.dust) { dust(lid.x + 0.5, lid.y + 0.5, 0, 6); cnt('sinkDust'); } }
        else if (M.k.plank) { dust(lid.x + 0.5, lid.y + 0.5, 0, 8); if (near(lid.x + 0.5, lid.y + 0.5, 6)) G.shake += 1.2; cnt('plankBreak'); }
      }
    }
    const O = E.order;
    if (O && M.k.order) {
      const f = O.fndC;
      if (f) {
        if (!O.solved && O.got > f.got) { try { P.kick += -2; G.hitstop = Math.max(G.hitstop || 0, 0.034); } catch (e) { } cnt('ordHit'); }
        else if (!O.solved && O.got === 0 && f.got > 0) { G.flashR = Math.max(G.flashR || 0, 0.15); cnt('ordWrong'); }
        if (O.solved && !f.solved && O.wall) { G.flashG = Math.max(G.flashG || 0, 0.35); try { sparks(O.wall[0] + 0.5, O.wall[1] + 0.5, 1.2, 14, RGB(255, 215, 110)); } catch (e) { } cnt('ordSolved'); }
      }
      O.fndC = { got: O.got, solved: !!O.solved };
    }
    if (M.k.gate) for (const g of (E.gates || [])) {
      const prev = g.fndCs; g.fndCs = g.state;
      if (prev === 'closed' && g.state === 'open') g.fndCt = 0.5;
      if (g.fndCt > 0) { g.fndCt -= dt; if (g.fndCt <= 0) { g.fndCt = 0; if (near(g.x + 0.5, g.y + 0.5, 14)) { dust(g.x + 0.5, g.y + 0.5, 0, 12); G.shake += 1.5; cnt('gateStop'); } } }
    }
  }
  (function reg(n) { try { if (window.M9 && M9.on) { M9.on('tick', dt => { try { tickC(dt); } catch (e) { fail('tick', e); } }); return; } } catch (e) { } if ((n || 0) < 100) setTimeout(() => reg((n || 0) + 1), 200); })();
})();
