// ===== fndW4 (fndF4 build, owner t709u): stage 6 arena games get a "CLEAR THE CHAMPIONS" objective with a live count.
//   ?fndW4=0  master off = the fndG3 build exactly (also ?fndF4=0)
// While the Minotaur's games run waves I and II (before he bursts in), a slim panel at the top centre, in the toast style, reads
//   CLEAR THE CHAMPIONS        WAVE I  -  3 LEFT
// The count is the same list the arena uses to end a wave (champions alive, or bones still able to reassemble), so it hits 0
// exactly when the next wave can start. Display only: it reads G.games, changes nothing in the fight.
(function () {
  'use strict';
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndW4') || z('fndF4');
  const M = window.FNDW4 = { v: 'fndW4a', on: !off, n: { draw: 0 }, err: [], last: null };
  M.st = () => ({ on: M.on, n: Object.assign({}, M.n), err: M.err.slice(), last: M.last });
  if (off) return;
  const fail = (w, e) => { if (M.err.length < 12) M.err.push(w + ': ' + String(e && e.message || e)); };
  const ROM = ['', 'I', 'II'];
  const TOT = { 1: 5, 2: 6 };
  function info() {
    const g = G.games; if (!g || !g.boss || g.boss.type !== 'minotaur' || !(g.wave === 1 || g.wave === 2)) return null;
    const live = G.enemies.filter(e => e.games && (e.alive || (e.reT > 0 && !e.reassembled)));
    return { wave: g.wave, left: live.length, tot: TOT[g.wave] };
  }
  M.info = info;
  function draw(ctx) {
    const f = info(); M.last = f; if (!f) return;
    const t1 = 'CLEAR THE CHAMPIONS', t2 = 'WAVE ' + ROM[f.wave] + '  -  ' + (f.left > 0 ? f.left + ' LEFT' : 'CLEARED');
    const w = Math.max(t1.length, t2.length) * 8 + 18, x = 240 - w / 2, y = 3;
    ctx.save(); ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(14,3,22,0.74)'; ctx.fillRect(x, y, w, 22);
    ctx.fillStyle = 'rgba(255,176,96,0.85)'; ctx.fillRect(x, y, w, 1); ctx.fillRect(x, y + 21, w, 1);
    text(ctx, t1, 240, y + 3, '#ffb060', 'center', 1);
    text(ctx, t2, 240, y + 12, f.left > 0 ? '#f0e8f0' : '#a0ffa0', 'center', 1);
    ctx.restore(); M.n.draw++;
  }
  let n = 0;
  const hook = () => {
    if (typeof drawHUD !== 'function' || typeof text !== 'function') { if (++n < 600) setTimeout(hook, 100); return; }
    const _dh = drawHUD;
    drawHUD = function (ctx) {
      const r = _dh.apply(this, arguments);
      try { if (G.state === 'play' && !G.paused && G.games) draw(ctx); } catch (e) { fail('draw', e); }
      return r;
    };
    for (const k of Object.keys(_dh)) try { drawHUD[k] = _dh[k]; } catch (e) { }
    M.hooked = 1;
  };
  setTimeout(hook, 300);
})();
