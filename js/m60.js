// ===== m60: FALL FIX + LOOK + HIT FX + ANIMATION (owner t493u-t496u). Overlays and safety only: no gameplay, balance, altar,
// weapon-stat or save changes. Hand/weapon pixel art untouched (transform/overlay only).
//   ?m60=0      -> everything off (m59 exactly)
//   ?m60fall=0  -> old fall rule (falling off an upper floor dumps you back to the stage, entrance stays used)
//   ?m60look=0  -> no lighting/edge pass   (sub: ?m60edge=0 ?m60rim=0 ?m60grade=0 ?m60bloom=0)
//   ?m60hit=0   -> no extra hit FX
//   ?m60anim=0  -> no extra animation
(function () {
  const Q = location.search, z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('m60');
  const M = window.M60 = { on: !off, k: { fall: !off && !z('m60fall'), look: !off && !z('m60look'), hit: !off && !z('m60hit'), anim: !off && !z('m60anim') }, n: {}, err: [], hooks: {} };
  M.k.edge = M.k.look && !z('m60edge'); M.k.rim = M.k.look && !z('m60rim'); M.k.grade = M.k.look && !z('m60grade'); M.k.bloom = M.k.look && !z('m60bloom');
  const fail = (t, e) => { if (M.err.length < 20) M.err.push(t + ': ' + (e && e.message || e)); };
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; };
  if (off) return;
  const todo = [];
  const poll = (name, fn) => todo.push([name, fn]);

  // ---------- 1) FALL (t493u "some i fell off the stage and couldnt go back") ----------
  // Upper floors: a fall snaps you back to your last safe footing ON that floor (same 12% HP slap as before, never kills),
  // instead of dumping you to the stage with the ladder already used. Before or after the clear (re-entering a cleared floor
  // would re-spawn its boss and coffer, so the ladder is NOT reopened; the floor's own back/forward exits still work).
  // Practice placement (m59 goboss) uses M60.safeNear() and sets lastSafe.
  M.safeNear = function (bx, by, r0) {
    const ok = (x, y) => { const c = cellAt(x, y); if (c < 0 || isSolid(c)) return false; const h = floorAt(x, y); if (!(h > -0.5 && h < 50)) return false;
      for (const [dx, dy] of [[0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6], [0.45, 0.45], [-0.45, 0.45], [0.45, -0.45], [-0.45, -0.45], [1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]]) {
        const c2 = cellAt(x + dx, y + dy); if (c2 < 0) return false; if (isSolid(c2)) continue; const h2 = floorAt(x + dx, y + dy); if (h2 < -0.4 || Math.abs(h2 - h) > 0.6) return false; }
      return true; };
    for (const r of [r0 || 4.5, 4, 3.5, 5, 3, 5.5, 2.5, 6]) for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; const x = bx + Math.cos(a) * r, y = by + Math.sin(a) * r; if (ok(x, y)) return [x, y]; }
    return null;
  };
  M.setSafe = function () { try { P.lastSafe = { x: P.x, y: P.y, z: floorAt(P.x, P.y) }; } catch (e) { } };
  if (M.k.fall) poll('fall', () => {
    const FL = window.M20 && M20.FL; if (!FL || typeof FL.tick !== 'function' || typeof FL.leave !== 'function') return false; if (FL._m60) return true;
    const _t = FL.tick;
    FL.tick = function (dt) {
      try {
        if (FL.cur && G.state === 'play' && !G.paused && P.z < -0.45 && P.vz < 0) {
          const def = FL.defs[FL.cur];
          if (def && def.which === 'up' && def.fallOut !== false) {
            const dmg = Math.round(P.maxhp * 0.12); P.hp = Math.max(1, P.hp - dmg); P.hurtT = 0.4; G.flashR = 0.35; G.shake += 6;
            const s = P.lastSafe || {}; let x = s.x, y = s.y;
            if (!(floorAt(x, y) > -0.5)) { const f = M.safeNear(x, y, 1); if (f) { x = f[0]; y = f[1]; } }
            P.x = x; P.y = y; P.z = floorAt(x, y); P.vz = 0; P.vx = P.vy = 0; P.iframes = Math.max(P.iframes || 0, 0.8);
            toast('YOU FALL', 'Caught on the ledge. (-' + dmg + ' HP)', '#ff9080', 2.2); cnt('fallSnap'); return;
          }
        }
      } catch (e) { fail('fall', e); }
      return _t.apply(this, arguments);
    };
    FL._m60 = 1; M.hooks.fall = 1; return true;
  });

  // ---------- run the hooks ----------
  let tries = 0;
  const iv = setInterval(() => {
    tries++;
    for (let i = todo.length - 1; i >= 0; i--) { try { if (todo[i][1]()) { M.hooks[todo[i][0]] = 1; todo.splice(i, 1); } } catch (e) { fail(todo[i][0], e); todo.splice(i, 1); } }
    if (!todo.length || tries > 400) clearInterval(iv);
  }, 80);
})();
