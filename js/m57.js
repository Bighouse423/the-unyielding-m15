// ===== m57: balance pass (owner OK t476u "Yeah do it all I approve"). No HP, altar price, boon, unlock or save changes. Weapon / hand pixels untouched.
//   ?m57=0      -> everything off (m56 exactly)
//   ?m57wolf=0  -> stage 4 Alpha of the Blood Moon as before
//   ?m57wpn=0   -> charged specials as before (Reaping Moon, Stormspire, Spirit Crescent, Returning Axe, Ruby Lance)
//   ?m57gold=0  -> Holy Greatsword heavy-strike wave stays the crimson blood wave
// ALPHA (HP 1750 unchanged): telegraphs +20% (claw .50->.60, pounce .75->.90, rend .55->.66, howl .85->1.02), his hits -20%
//   (claw swipe 13->10, pounce 24->19, rend 18->14, rings 10/12/14->8/10/11), adds: one werewolf per howl (phase 2 was 2) and never more than 2 alive.
// SPECIALS (designed one-target numbers; sword mods / boss 0.6 factor still apply as before):
//   REAPING MOON  50 out + 30 return, pull 5 -> 34 + 20, pull 3   (measured 218-244 on the nearest dummy, ~3x its 80 design)
//   STORMSPIRE    40 + 20, strike radius 1.8 -> 34 + 16, strike radius 1.3 (lightning 22 / 34 unchanged)
//   SPIRIT CRESCENT 18 dmg, 2 foes -> 26 dmg, 3 foes, beam 0.9 -> 1.0 wide
//   RETURNING AXE 26 + 26 -> 32 + 30, range 6.5 -> 7.5 (twin-axe relic 26+26 -> 30+28 per axe)
//   RUBY LANCE    beam 0.45 -> 0.8 wide (34 dmg, heal unchanged)
// GOLD WAVE: with the Holy Greatsword art on, the heavy-strike wave (same 34 damage, same path) is drawn as gold light: gold sprite,
//   glow, light and sparks, no blood paint. Any other blood wave (enemy attacks) stays crimson.
(function () {
  const Q = location.search, z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('m57');
  const M = window.M57 = { on: !off, k: { wolf: !off && !z('m57wolf'), wpn: !off && !z('m57wpn'), gold: !off && !z('m57gold') }, n: { wu: 0, hit: 0, sum: 0, sumCut: 0, tune: 0, gold: 0 }, err: [], hooks: {} };
  const fail = (t, e) => { if (M.err.length < 20) M.err.push(t + ': ' + (e && e.message || e)); };
  if (off) return;

  // ---------- wolf ----------
  const WU = 1.2, DMG = 0.8;
  function hookWU() {
    if (!M.k.wolf) return true;
    if (typeof AW_WU === 'undefined') return false; if (AW_WU.m57) return true;
    for (const k of Object.keys(AW_WU)) { AW_WU[k] = Math.round(AW_WU[k] * WU * 100) / 100; M.n.wu++; }
    Object.defineProperty(AW_WU, 'm57', { value: 1, enumerable: false }); return true;
  }
  function hookHit() {
    if (!M.k.wolf) return true;
    if (typeof hurtPlayer !== 'function') return false; if (hurtPlayer._m57) return true;
    const _h = hurtPlayer;
    hurtPlayer = function (dmg, sx, sy, opt) {
      try { const s = opt && opt.src; if (s && s.type === 'alphawolf' && typeof dmg === 'number' && dmg > 1) { arguments[0] = Math.max(1, Math.round(dmg * DMG)); M.n.hit++; } } catch (e) { fail('hit', e); }
      return _h.apply(this, arguments);
    };
    for (const k of Object.keys(_h)) try { hurtPlayer[k] = _h[k]; } catch (e) { }
    hurtPlayer._m57 = 1; return true;
  }
  function hookSum() {
    if (!M.k.wolf) return true;
    if (typeof beastSummon !== 'function') return false; if (beastSummon._m57) return true;
    const _s = beastSummon;
    beastSummon = function (e, type, n) {
      try {
        if (e && e.type === 'alphawolf') {
          const kids = G.enemies.filter(o => o.summoned && o.alive).length;
          let m = Math.min(n | 0, 1); if (kids >= 2) m = 0;
          if (m < n) M.n.sumCut += n - m; M.n.sum += m; if (m <= 0) return; arguments[2] = m;
        }
      } catch (er) { fail('sum', er); }
      return _s.apply(this, arguments);
    };
    for (const k of Object.keys(_s)) try { beastSummon[k] = _s[k]; } catch (e) { }
    beastSummon._m57 = 1; return true;
  }

  // ---------- specials ----------
  const TUNE = {
    voidhal: { dmg: 34, ret: 20, pull: 3 },
    halberd: { dmg: 34, ret: 16, sr: 1.3 },
    base: { dmg: 26, maxHits: 3, w: 1.0 },
    ruby: { w: 0.8 },
  };
  M.TUNE = TUNE;
  M.tune = function (k, o) {
    if (!M.k.wpn || !o) return o;
    try {
      if (k === 'axe') { const r = Object.assign({}, o); if (o.twin) { r.dmg = 30; r.ret = 28; } else { r.dmg = 32; r.ret = 30; } r.range = 7.5; M.n.tune++; return r; }
      const t = TUNE[k]; if (!t) return o;
      M.n.tune++; return Object.assign({}, o, t);
    } catch (e) { fail('tune', e); return o; }
  };

  // ---------- gold wave ----------
  let goldTex = null;
  function gold() {
    if (goldTex) return goldTex; const T = Engine.tex && Engine.tex.bloodwave; if (!T || !T.d) return null;
    const d = new Uint32Array(T.d.length);
    for (let i = 0; i < d.length; i++) { const p = T.d[i], a = p >>> 24; if (!a) { d[i] = p; continue; } const r = p & 255, g = (p >> 8) & 255, b = (p >> 16) & 255, l = Math.min(255, 0.55 * r + 0.3 * g + 0.15 * b + 40);
      const R = Math.min(255, l * 1.12 + 30), G2 = Math.min(255, l * 0.9 + 18), B = Math.min(255, l * 0.42); d[i] = (a << 24) | ((B | 0) << 16) | ((G2 | 0) << 8) | (R | 0); }
    goldTex = Object.assign({}, T, { d }); Engine.tex.m57goldwave = goldTex; return goldTex;
  }
  const holy = () => !!(window.M48 && M48.on && M48.holy && M48.art !== false) && P && P.wpn && P.wpn.sword === 'great';
  const spr = (p, t) => ({ tex: 'm57goldwave', x: p.x, y: p.y, z: p.z - 0.25, w: 1.3, h: 0.5, lit: false, glow: 0.5, flip: (G.t * 10 | 0) % 2 === 0 });
  function goldTick() {
    if (!M.k.gold || !G || !G.projectiles || !holy()) return;
    for (const p of G.projectiles) {
      if (p.m57s || p.type !== 'bloodwave') continue; p.m57s = 1;
      if (p.reflected && !p.owner && p.dmg === 0 && Math.abs((p.life || 0) - 1.1) < 0.2 && Math.hypot(p.x - P.x, p.y - P.y) < 1.5) {
        if (!gold()) continue; p.m57g = 1; p.spr = spr; M.n.gold++;
      }
    }
  }
  function hookGold() {
    if (!M.k.gold) return true;
    if (typeof damageEnemy !== 'function' || typeof render !== 'function') return false; if (render._m57) return true;
    const _r = render; const w = function () { try { goldTick(); } catch (e) { fail('gold', e); } return _r.apply(this, arguments); };
    for (const k of Object.keys(_r)) try { w[k] = _r[k]; } catch (e) { } w._m57 = 1; render = w; return true;
  }

  const todo = [['wu', hookWU], ['hit', hookHit], ['sum', hookSum], ['gold', hookGold]];
  M.todo = todo;
  const tick = () => { for (const [k, f] of todo) if (!M.hooks[k]) try { if (f()) M.hooks[k] = 1; } catch (e) { fail('hook-' + k, e); } };
  tick(); let tries = 0; const iv = setInterval(() => { tick(); if (++tries > 80 || todo.every(([k]) => M.hooks[k])) clearInterval(iv); }, 80);
})();
