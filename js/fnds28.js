// fndS28a: BELL TRAP fix. Stage 2's great bell (m38 set-piece room; also the reliquary and the altar, same collider) is a small
// round blocker in m38's blocked() wrapper. Walking into it is fine, but anything that places the player directly (blink / pierce landing behind a foe,
// crowd unstick, pulls, respawns) can drop the player inside the circle. Once inside, every small move step is still inside, so nothing can move out.
// Fix: if the player is inside one of these colliders (same test m38 uses, including its z < floor + 0.8 rule), step them out to the nearest free spot
// just outside it. Only the player's position changes, and only while trapped. Striking the bell / reliquary / altar is untouched.
// Switches: ?fndS28=0 (exactly fndS27a), ?fndS28bell=0.
(function () {
  const q = new URLSearchParams(location.search);
  if (q.get('fndS28') === '0' || q.get('fndS28bell') === '0') return;
  const M = window.FNDS28 = { v: 'fndS28a', bell: true, n: { freed: 0, checks: 0 }, log: [] };
  const PRAD = () => (typeof PR === 'number' ? PR : 0.24);
  function rooms() { try { return (typeof LEVEL !== 'undefined' && LEVEL && Array.isArray(LEVEL.m38rooms)) ? LEVEL.m38rooms : []; } catch (e) { return []; } }
  function insideAny(x, y, z, RM) {
    for (const o of RM) { if (!o || !o.solid) continue; const dx = x - o.x, dy = y - o.y, rr = o.solid + PRAD(); if (dx * dx + dy * dy < rr * rr && z < o.f + 0.8) return o; }
    return null;
  }
  function wallFree(x, y) {   // walls / ledges only (the m38 circles are checked separately)
    const r = PRAD(), x0 = Math.floor(x - r), x1 = Math.floor(x + r), y0 = Math.floor(y - r), y1 = Math.floor(y + r);
    for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
      if (cx < 0 || cy < 0 || cx >= MW || cy >= MH) return false;
      const i = cy * MW + cx; if (SOLID[i]) return false;
      if (FH[i] > P.z + 0.33) return false;
    }
    return true;
  }
  function tick() {
    try {
      const RM = rooms(); if (!RM.length || typeof P === 'undefined' || typeof G === 'undefined' || G.state !== 'play') return;
      M.n.checks++;
      const o = insideAny(P.x, P.y, P.z, RM); if (!o) return;
      const rr = o.solid + PRAD() + 0.04;
      const dx = P.x - o.x, dy = P.y - o.y, a0 = (dx || dy) ? Math.atan2(dy, dx) : (P.ang + Math.PI);
      let best = null;
      for (let ring = 0; ring < 4 && !best; ring++) {
        const R = rr + ring * 0.25;
        for (let k = 0; k < 24; k++) {
          const a = a0 + ((k % 2) ? 1 : -1) * Math.ceil(k / 2) * (Math.PI / 12);
          const x = o.x + Math.cos(a) * R, y = o.y + Math.sin(a) * R;
          if (!wallFree(x, y) || insideAny(x, y, P.z, RM)) continue;
          best = [x, y]; break;
        }
      }
      if (best) { if (M.log.length < 10) M.log.push([o.kind, +P.x.toFixed(2), +P.y.toFixed(2), +best[0].toFixed(2), +best[1].toFixed(2)]); P.x = best[0]; P.y = best[1]; M.n.freed++; }
    } catch (e) { M.err = String(e && e.message || e); }
  }
  setInterval(tick, 50);
})();
