// m63 - THE STARBREAKER: a throwable shield (owner t516u/t518u/t519u/t521u/t524u) + m62b stagger read.
// It upgrades the off-hand SHIELD you already switch to (Tab / 1-2 / Triangle): switching is unchanged.
//   Block: hold the off-hand button (RMB / K / L2). Bash: attack while blocking (unchanged). THROW: keep ATTACK held while blocking
//   to charge (glow builds), release to throw. It ricochets through up to 3 foes (4 at full charge), flies back, and you catch it.
//   No block while it is out. No mana. Wider perfect-parry window; a perfect parry reflects ANY projectile and bashes.
// Offered as a legendary pickup from stage 3 on; reaching stage 3 unlocks it for good (SAVE.unl.m63shield, additive).
// Switches: ?m63=0 all off | ?m63stag=0 heavy-hit stagger offset (m62b) | ?m63fx=0 extra throw/charge/catch FX
//   ?m63parry=0 no wider window / reflect-all / parry bash | ?m63offer=0 no guaranteed stage-3 offer | ?m63hint=0 no prompts
(function () {
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q), off = z('m63');
  const M = window.M63 = { on: !off, k: {}, n: {}, err: [] };
  const O = k => !z('m63o') && !z('m63o' + k);   // m63o: ?m63o=0 all off, ?m63o1=0 catch flash/charge, ?m63o6=0 disc back
  for (const k of ['stag', 'fx', 'parry', 'offer', 'hint', 'los', 'hq', 'bur', 'card', 'strap', 'joint']) M.k[k] = !off && !z('m63' + k);
  const fail = (t, e) => { if (M.err.length < 20) M.err.push(t + ': ' + (e && e.message || e)); };
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; };
  if (off) return;
  const poll = (name, fn) => { let n = 0; const go = () => { let ok = false; try { ok = fn(); } catch (e) { fail(name, e); ok = true; } if (!ok && ++n < 300) setTimeout(go, 120); }; go(); };
  const cp = (f, g) => { for (const x of Object.keys(f)) try { g[x] = f[x]; } catch (e) { } };
  const R = (a, b) => a + Math.random() * (b - a), cl = (v, a, b) => Math.max(a, Math.min(b, v));
  // balance knobs (logged in reports/m63; M63.B is live-tunable for the measurement runs)
  const B = M.B = { dmg0: 36, dmgK: 30, decay: 0.85, bounce: 3, retFrac: 0.3, sp: 15, back: 19, range: 9, seek: 7, bashMul: 2, parryW: 0.30, chg0: 0.25, chgFull: 0.75 };
  const has = M.has = () => !!(P.mods && P.mods.m63sh);
  const GOLD = [255, 208, 96], CRIM = [232, 48, 72];

  // ---------------- pixel art (generated, crisp, game palette) ----------------
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const hexc = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  // front face: a gothic Bighouse buckler - blackened iron with engraved spokes, a riveted gold rim, a thin dark-silver bevel
  // and the Baron's crimson skull sigil (violet eye-glow) at the boss. Spins with the throw. (No concentric tricolour rings, no star.)
  const SKULL = ['...#####...', '.#########.', '###########', '##ooo#ooo##', '##ooo#ooo##', '###########', '.####.####.', '..#######..', '..#.#.#.#..', '..#######..'];
  function discFace(S, squash, spin, blur) {
    const c = cv(S, S), x = c.getContext('2d'), id = x.createImageData(S, S), d = id.data, cx = (S - 1) / 2, rx = S / 2 - 1, ry = rx * squash, cs = Math.cos(spin), sn = Math.sin(spin);
    for (let py = 0; py < S; py++) for (let px = 0; px < S; px++) {
      const u = (px - cx) / rx, v = (py - cx) / ry, r = Math.hypot(u, v); if (r > 1) continue;
      const l = (-u * 0.6 - v * 0.8) * 0.5 + 0.5, th = BAYER[(py & 3) * 4 + (px & 3)] / 16, tone = (a, b, cc) => hexc(l > 0.62 + th * 0.2 ? a : l < 0.32 + th * 0.2 ? cc : b);
      const ru = u * cs + v * sn, rv = -u * sn + v * cs, ang = Math.atan2(rv, ru);
      let col;
      if (r > 0.965) col = hexc('#120a04');
      else if (r > 0.86) { col = tone('#ffe08a', '#d8a440', '#7a4c14'); if (!blur && Math.abs(((ang / (Math.PI / 6)) % 1 + 1) % 1 - 0.5) < 0.13 && r > 0.89 && r < 0.94) col = hexc('#fff6d0'); }
      else if (r > 0.83) col = hexc('#0c0c12');
      else if (r > 0.79) col = tone('#b8bed4', '#7a8098', '#3e4256');
      else {
        col = tone('#4a4e60', '#2e313e', '#17181f');
        const spoke = Math.abs(((ang / (Math.PI / 4)) % 1 + 1) % 1 - 0.5) > 0.46;
        if (!blur && spoke && r > 0.42) col = hexc('#0e0f14');                       // engraved cross / saltire spokes
        if (!blur && r > 0.40 && r < 0.43) col = hexc('#0e0f14');                    // inner engraved ring
      }
      if (r < 0.40) {
        if (blur) { if (r < 0.30) col = r < 0.12 ? hexc('#ff6070') : tone('#e83048', '#a8142a', '#5a0814'); }
        else { const bx = Math.floor((ru + 0.33) / 0.66 * 11), by = Math.floor((rv + 0.30) / 0.60 * 10), row = SKULL[by];
          if (row && bx >= 0 && bx < 11) { const ch = row[bx]; if (ch === '#') col = tone('#ff6070', '#c8203a', '#5a0814'); else if (ch === 'o') col = (bx === 3 || bx === 7) && by === 4 ? hexc('#d890ff') : hexc('#16060e'); } }
      }
      const o = (py * S + px) * 4; d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = 255;
    }
    x.putImageData(id, 0, 0); return c;
  }
  // viewmodel: the BACK of the disc as held on the forearm (same 160x190 frame + grip points as vm_shield_in, so the hand/strap art is untouched)
  function discBack() {
    const O6 = O('6');
    const W0 = 160, H0 = 190, c = cv(W0, H0), x = c.getContext('2d'), id = x.createImageData(W0, H0), d = id.data, cx = 80, cy = 95, rx = 76, ry = 90;
    for (let py = 0; py < H0; py++) for (let px = 0; px < W0; px++) {
      const u = (px - cx) / rx, v = (py - cy) / ry, r = Math.hypot(u, v); if (r > 1) continue;
      const th = BAYER[(py & 3) * 4 + (px & 3)] / 16, l = (-u * 0.5 - v * 0.85) * 0.5 + 0.5;
      let col;
      if (r > 0.965) col = '#1a1008';
      else if (O6) {   // m63o6: blackened-iron back (face language): gold lip -> dark iron body with a dark saltire + inner ring, no crimson band, no concentric target bands
        if (r > 0.88) col = l > 0.55 + th * 0.2 ? '#ffe08a' : l < 0.3 + th * 0.2 ? '#7a4c14' : '#d8a440';
        else if (r > 0.855) col = '#0e0f14';
        else { const sa = Math.abs(Math.abs(u) - Math.abs(v)) < 0.035, ir = Math.abs(r - 0.52) < 0.022, ir2 = r < 0.12;
          col = (sa && r > 0.12) || ir || ir2 ? '#0e0f14' : (l > 0.62 + th * 0.25 ? '#4a4e60' : l < 0.3 + th * 0.2 ? '#17181f' : '#2e313e'); }
      }
      else if (r > 0.90) col = l > 0.55 + th * 0.2 ? '#ffe08a' : l < 0.3 + th * 0.2 ? '#8a5a1c' : '#d8a440';    // gold lip
      else if (r > 0.865) col = l > 0.5 ? '#ff6070' : '#c8203a';                                                // crimson edge peeking round
      else { const ring = (r * 9) % 1 < 0.12; col = ring ? '#262a3a' : (l > 0.62 + th * 0.25 ? '#6a7090' : l < 0.3 + th * 0.2 ? '#2e3246' : '#464c66'); }  // hammered steel, concentric bands
      const q = hexc(col), o = (py * W0 + px) * 4; d[o] = q[0]; d[o + 1] = q[1]; d[o + 2] = q[2]; d[o + 3] = 255;
    }
    x.putImageData(id, 0, 0);
    // leather grips where the original shield has them (brace across the top, hand-grip near top-middle, arm straps lower-left)
    const bar = (x0, y0, x1, y1, w, c1, c2) => { x.save(); x.translate(x0, y0); x.rotate(Math.atan2(y1 - y0, x1 - x0)); const L = Math.hypot(x1 - x0, y1 - y0); x.fillStyle = '#1a0e06'; x.fillRect(-1, -w / 2 - 1, L + 2, w + 2); x.fillStyle = c1; x.fillRect(0, -w / 2, L, w); x.fillStyle = c2; x.fillRect(0, -w / 2, L, 2); for (let i = 4; i < L - 2; i += 7) { x.fillStyle = '#5a3412'; x.fillRect(i, -w / 2 + 2, 2, w - 3); } x.restore(); };
    if (!M.k.strap) bar(22, 34, 136, 22, 9, '#a86a2a', '#e0a050');   // m63e: top brace strap removed (owner t526u: it floated above the fist); ?m63strap=0 restores it
    bar(72, 38, 108, 86, 10, '#8a5220', '#c8843c');
    if (!M.k.strap) bar(30, 82, 62, 118, 9, '#8a5220', '#c8843c');   // m63g: this baked arm strap duplicated vm_shield_strap (drawn over the arm anyway) and peeked out under the wrist; ?m63strap=0 restores
    if (!M.k.strap) for (const [px, py] of [[27, 83], [56, 112]]) { x.fillStyle = '#1a0e06'; x.fillRect(px - 5, py - 5, 11, 12); x.fillStyle = '#ffd848'; x.fillRect(px - 4, py - 4, 9, 10); x.fillStyle = '#8a6a10'; x.fillRect(px - 1, py - 1, 2, 4); }
    // rivets round the inner rim
    for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; x.fillStyle = '#e8ecf8'; x.fillRect(Math.round(cx + Math.cos(a) * rx * 0.83) - 1, Math.round(cy + Math.sin(a) * ry * 0.83) - 1, 2, 2); }
    return c;
  }
  const toTex = (name, c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height); Engine.tex[name] = { w: c.width, h: c.height, d: new Uint32Array(d.data.buffer) }; };
  let artOK = false;
  function art() {
    if (artOK || typeof Engine === 'undefined' || !Engine.imgs || !Engine.tex) return artOK;
    Engine.imgs.m63_in = discBack(); Engine.imgs.m63_none = cv(160, 190);
    const hud = discFace(22, 1, 0, false); Engine.imgs.m63_hud = hud; const hd = cv(22, 22), hx = hd.getContext('2d'); hx.globalAlpha = 0.35; hx.drawImage(hud, 0, 0); Engine.imgs.m63_hudout = hd;
    const ic = cv(66, 64), ix = ic.getContext('2d'); const g = ix.createRadialGradient(33, 32, 8, 33, 32, 32); g.addColorStop(0, 'rgba(255,210,100,0.55)'); g.addColorStop(1, 'rgba(255,210,100,0)'); ix.fillStyle = g; ix.fillRect(0, 0, 66, 64); ix.drawImage(discFace(50, 1, 0.3, false), 8, 7); Engine.imgs.ic_m63shield = ic;
    for (let i = 0; i < 8; i++) toTex('m63_d' + i, discFace(48, 0.62, i * Math.PI / 16, false));
    toTex('m63_db', discFace(48, 0.62, 0, true));
    artOK = true; cnt('art'); return true;
  }
  poll('art', art);
  // m63h: resting shield hand (both shields) uses the same gauntlet frame as the raised pose (vm_ls3d frame 1), so the cuff runs square into
  // the forearm like it does when raised (frame 0, the m9l/m9m idle re-bake, met the vambrace at a kink; owner t530). Frame 0 is never picked now,
  // so m9l/m9m stand down on their own. Hand art untouched. ?m63joint=0 = old idle fist.
  poll('joint', () => { if (typeof H3D === 'undefined' || !H3D.vm_ls3d) return false; if (M.k.joint) { H3D.vm_ls3d.frames[0].k = 99; cnt('joint'); } return true; });
  M.sn = () => !has() ? 'vm_shield_in' : (P.m63out ? 'm63_none' : (artOK ? 'm63_in' : 'vm_shield_in'));
  M.hud = () => has() && artOK ? (P.m63out ? Engine.imgs.m63_hudout : Engine.imgs.m63_hud) : null;
  M.refl = p => has() && M.k.parry;

  // ---------------- unlock + pickup ----------------
  const DEBUGRUN = /[?&](stage|kit|depth)=/.test(Q);
  const unlocked = M.unlocked = () => { try { return !!(SAVE && SAVE.unl && SAVE.unl.m63shield); } catch (e) { return false; } };
  function markUnlock() {
    try { if (unlocked() || !RUN || !RUN.on || RUN.stage < 3 || !SAVE) return; SAVE.unl = SAVE.unl || {}; SAVE.unl.m63shield = 1; if (!DEBUGRUN && typeof writeSave === 'function') writeSave(); cnt('unlock');
      if (M.k.hint) hintQ('NEW WEAPON UNLOCKED', 'THE STARBREAKER can now be found', 2.6); } catch (e) { fail('unlock', e); }
  }
  const PADON = () => typeof PAD !== 'undefined' && PAD.connected;
  const prompt = () => PADON() ? 'Hold L2 to block - keep R2 held to charge, release to THROW' : 'Hold RMB/K to block - keep LMB/J held to charge, release to THROW';
  // m63b: hint queue - Starbreaker hints wait for a calm moment (no awake foe within 9 tiles, no multi-kill banner,
  // no big text, no stage card, no other toast) so they never stack on fight text. ?m63hq=0 -> show at once (m63a).
  const HQ = M.hq = [];
  const calm = () => { try {
    if (G.state !== 'play' || G.paused || (G.toasts && G.toasts.length) || G.bigText) return false;
    if (window.M11 && M11.MK && M11.MK.banner) return false; if (window.M15 && M15.card && M15.card()) return false;
    for (const e of G.enemies) if (e.alive && e.awake && !e.hidden && Math.hypot(e.x - P.x, e.y - P.y) < 9) return false;
    return true; } catch (e) { return true; } };
  function hintQ(t1, t2, dur) { if (!M.k.hq) { try { toast(t1, typeof t2 === 'function' ? t2() : t2, '#ffd060', dur); } catch (e) { } return; } HQ.push({ t1, t2, dur, q: G.t }); cnt('hq'); }
  function hintTick() { if (!HQ.length) return; const h = HQ[0]; if (calm() || G.t - h.q > 90) { HQ.shift(); try { toast(h.t1, typeof h.t2 === 'function' ? h.t2() : h.t2, '#ffd060', h.dur); cnt(G.t - h.q > 90 ? 'hqLate' : 'hqShow'); } catch (e) { } } }
  // m63b: the reward card called it SWORD / "replaces sword" (m12a guesses the slot from the id) -> SHIELD / replaces shield. ?m63card=0 -> m63a
  if (M.k.card) poll('card', () => {
    if (typeof text !== 'function' || !window.M12) return false; if (text._m63) return true;
    const _t = text;
    text = function (ctx, str) { try { if (typeof str === 'string' && G.state === 'pick' && M12.card && M12.card.id === 'm63shield') { if (str === 'SWORD') { arguments[1] = 'SHIELD'; cnt('cardFix'); } else if (/^replaces (sword|whip|ranged)$/.test(str)) arguments[1] = 'replaces shield'; } } catch (e) { } return _t.apply(this, arguments); };
    cp(_t, text); text._m63 = 1; return true;
  });
  // m63b: saves that already reached stage 3 before m63 existed get it unlocked on load (additive)
  const legacyUnlock = M.legacyUnlock = () => { try { if (unlocked() || typeof SAVE === 'undefined' || !SAVE || !SAVE.best || !(SAVE.best.stage >= 3)) return false; SAVE.unl = SAVE.unl || {}; SAVE.unl.m63shield = 1; if (!DEBUGRUN && typeof writeSave === 'function') writeSave(); cnt('unlockOld'); return true; } catch (e) { fail('legacy', e); return false; } };
  poll('legacy', () => { if (typeof SAVE === 'undefined') return false; legacyUnlock(); return true; });
  const ITEM = { id: 'm63shield', kind: 'WEAPON', r: 'legendary', name: 'THE STARBREAKER', icon: 'ic_m63shield', slot: 'shield',
    desc: 'Replaces your shield. While blocking, hold ATTACK to charge and release to THROW: it ricochets through 3 foes (4 at full charge) and returns. Wider parry; parries reflect any shot and bash.',
    ok: () => unlocked() && RUN.stage >= 3 && !has(),
    take() { P.mods.m63sh = 1; P.m63out = false; cnt('take'); try { if (window.M11 && M11.armory && M11.armory.learn) M11.armory.learn('m63shield'); } catch (e) { }
      if (M.k.hint) hintQ('THE STARBREAKER', prompt, 4); } };
  poll('upg', () => {
    if (typeof UPG === 'undefined' || typeof rollChoices !== 'function') return false;
    if (!UPG.find(u => u.id === 'm63shield')) UPG.push(ITEM);
    if (M.k.offer && !rollChoices._m63) {
      const _rc = rollChoices;
      rollChoices = function (mini) {
        const out = _rc.apply(this, arguments);
        try { if (!mini && Array.isArray(out) && RUN.on && ITEM.ok() && !out.includes(ITEM) && (!RUN.m63seen || Math.random() < 0.35)) {
          RUN.m63seen = 1; const wi = out.findIndex(u => u && u.kind === 'WEAPON'); if (wi >= 0) out[wi] = ITEM; else if (out.length >= 3) out[out.length - 1] = ITEM; else out.push(ITEM); cnt('offer'); } } catch (e) { fail('offer', e); }
        return out;
      };
      cp(_rc, rollChoices); rollChoices._m63 = 1;
    }
    return true;
  });
  poll('ach', () => {
    if (!window.ACH || !ACH.list) return false;
    for (const [id, n, d] of [['m63ricochet', 'RICOCHET', 'Hit 4 foes with one Starbreaker throw.'], ['m63bash', 'UNBREAKABLE', 'Perfect-parry with the Starbreaker.']]) if (!ACH.list.find(a => a.id === id)) ACH.list.push({ id, n, d });
    return true;
  });
  const ach = id => { try { if (window.ACH && ACH.unlock && !DEBUGRUN) ACH.unlock(id); cnt('ach_' + id); } catch (e) { } };

  // ---------------- the throw ----------------
  const S = M.S = { chg: null, T: null, fx: [], ghosts: [], hintN: 0, catchT: -9, throwT: -9, readyPing: false };
  const atkHeld = () => !!(MB[0] || K.KeyJ || (typeof PAD !== 'undefined' && PAD.r2));
  const solidAt = (x, y, zz) => { const c = cellAt(x, y); return c < 0 || SOLID[c] || FH[c] > zz; };
  function ping(x, y, zz, big) { S.fx.push({ k: 'ping', x, y, z: zz, t: G.t, big }); if (S.fx.length > 24) S.fx.shift(); try { sparks(x, y, zz, big ? 18 : 10, RGB(255, 220, 120)); SFX.play('glint', big ? 0.9 : 0.6); } catch (e) { } }
  // m63b: the disc only seeks foes it can actually fly to (sampled path at disc height, not just eye LOS) - ?m63los=0 -> m63a
  const pathClear = (x, y, zz, e) => { if (!M.k.los) return true; const ez = Math.max(zz, e.z + e.h * 0.55), dx = e.x - x, dy = e.y - y, L = Math.hypot(dx, dy), n = Math.max(1, Math.ceil(L / 0.2));
    for (let i = 1; i < n; i++) { const f = i / n, px = x + dx * f, py = y + dy * f; if (Math.hypot(e.x - px, e.y - py) < (e.r || 0.4)) break; if (solidAt(px, py, zz + (ez - zz) * f)) return false; } return true; };
  function nextTarget(x, y, hit, zz) {
    let best = null, bd = B.seek;
    for (const e of G.enemies) { if (!e.alive || e.hidden || hit.has(e) || e.intangible) continue; const d = Math.hypot(e.x - x, e.y - y); if (d < bd && (typeof losTo !== 'function' || losTo(x, y, e.x, e.y)) && pathClear(x, y, zz == null ? P.z + 1 : zz, e)) { bd = d; best = e; } }
    return best;
  }
  function doThrow(lvl) {
    const a = P.ang, pz = P.z + 1.0;
    S.T = { ph: 'out', x: P.x + Math.cos(a) * 0.5, y: P.y + Math.sin(a) * 0.5, z: pz, vx: Math.cos(a) * B.sp, vy: Math.sin(a) * B.sp, d: 0, t: 0, lvl, hits: 0, max: B.bounce + (lvl >= 0.95 ? 1 : 0), hit: new Set(), rhit: new Set(), tgt: null, spin: 0, walls: 0, chk: 0 };
    // aim assist: lock the first foe inside a ~22 degree cone (closest along the aim), like the crossbow's forgiving ray
    { let best = null, bs = 1e9; for (const e of G.enemies) { if (!e.alive || e.hidden || e.intangible) continue; const dx = e.x - P.x, dy = e.y - P.y, d = Math.hypot(dx, dy); if (d > B.range || d < 0.3) continue;
        const da = Math.abs(angDiff(Math.atan2(dy, dx), a)); if (da > 0.38 || (typeof losTo === 'function' && !losTo(P.x, P.y, e.x, e.y)) || !pathClear(P.x, P.y, pz, e)) continue; const sc = d * (1 + da * 3); if (sc < bs) { bs = sc; best = e; } }
      if (best) S.T.tgt = best; }
    P.m63out = true; P.shieldUp = false; P.shieldKick = 1; S.throwT = G.t; G.shake += 2 + 2 * lvl;
    try { SFX.play('swingH', 0.9); if (lvl > 0.9) SFX.play('glint', 0.8); rumbleFx && rumbleFx('parry'); } catch (e) { }
    cnt('throw'); M.last = { lvl: +lvl.toFixed(2), max: S.T.max };
  }
  function hitFoe(e, ret) {
    const T = S.T, dmg = ret ? (B.dmg0 + B.dmgK * T.lvl) * B.retFrac : (B.dmg0 + B.dmgK * T.lvl) * Math.pow(B.decay, T.hits);
    const L = Math.hypot(T.vx, T.vy) || 1, boss = e.d && e.d.boss;
    damageEnemy(e, dmg, { dx: T.vx / L, dy: T.vy / L, dz: 0.3, kb: boss ? 0 : (ret ? 1.5 : 3.4), heavy: !ret, src: 'm63', col: '#ffd060' });
    if (!ret && e.alive && !boss) { e.stagger = Math.max(e.stagger || 0, 0.55); e.state = 'stagger'; e.st = 0; e.atk = null; }
    if (!ret) G.hitstop = Math.max(G.hitstop || 0, 0.035);
    ping(e.x - T.vx / L * 0.3, e.y - T.vy / L * 0.3, T.z, !ret); M.dmgLog = (M.dmgLog || 0) + dmg; cnt(ret ? 'retHit' : 'hit');
  }
  function catchIt(silent) {
    const T = S.T; S.T = null; P.m63out = false; if (silent) return;
    P.shieldKick = 1; S.catchT = G.t; G.shake += 2.5;
    try { SFX.play('block', 0.9); SFX.play('glint', 0.5); rumbleFx && rumbleFx('block'); } catch (e) { }
    if (T && T.hits >= 4) ach('m63ricochet'); cnt('catch');
  }
  function stepThrow(dt) {
    const T = S.T; if (!T) return; T.t += dt; T.spin += dt * 26;
    if (G.state !== 'play' || T.t > 4.5) { catchIt(G.state !== 'play'); return; }
    S.ghosts.unshift({ x: T.x, y: T.y, z: T.z, f: T.spin }); if (S.ghosts.length > 3) S.ghosts.pop();
    const steps = Math.max(1, Math.ceil(Math.hypot(T.vx, T.vy) * dt / 0.12)), h = dt / steps;
    for (let s = 0; s < steps && S.T; s++) {
      if (T.ph === 'out') {
        if (T.tgt && M.k.los && (T.chk += h) > 0.08) { T.chk = 0; if (T.tgt.alive && !T.tgt.hidden && !pathClear(T.x, T.y, T.z, T.tgt)) { const nt = T.hits < T.max ? nextTarget(T.x, T.y, T.hit, T.z) : null; if (nt) T.tgt = nt; else { T.ph = 'back'; T.tgt = null; cnt('noPath'); continue; } } }
        if (T.tgt) { if (!T.tgt.alive || T.tgt.hidden) T.tgt = null; else { const dx = T.tgt.x - T.x, dy = T.tgt.y - T.y, l = Math.hypot(dx, dy) || 1; T.vx = dx / l * B.sp; T.vy = dy / l * B.sp; T.z += ((T.tgt.z + T.tgt.h * 0.55) - T.z) * Math.min(1, h * 10); } }
        const nx = T.x + T.vx * h, ny = T.y + T.vy * h;
        if (solidAt(nx, ny, T.z)) {
          ping(T.x, T.y, T.z, false); T.walls++; const nt = T.hits < T.max && (!M.k.los || T.walls < 2) ? nextTarget(T.x, T.y, T.hit, T.z) : null; cnt('wall');
          if (nt) T.tgt = nt; else { T.ph = 'back'; T.tgt = null; continue; }
          if (solidAt(T.x + Math.sign(T.vx) * 0.12, T.y, T.z)) T.vx = -T.vx; if (solidAt(T.x, T.y + Math.sign(T.vy) * 0.12, T.z)) T.vy = -T.vy; continue;
        }
        T.x = nx; T.y = ny; T.d += B.sp * h;
        for (const e of G.enemies) {
          if (!e.alive || e.hidden || T.hit.has(e)) continue;
          if (Math.hypot(e.x - T.x, e.y - T.y) < (e.r || 0.4) + 0.32 && T.z > e.z - 0.2 && T.z < e.z + e.h + 0.3) {
            T.hit.add(e); hitFoe(e, false); T.hits++; T.d = 0;
            const nt = T.hits < T.max ? nextTarget(T.x, T.y, T.hit, T.z) : null;
            if (nt) T.tgt = nt; else { T.ph = 'back'; T.tgt = null; }
            break;
          }
        }
        if (T.ph === 'out' && T.d > B.range && !T.tgt) T.ph = 'back';
      } else {
        const tx = P.x + Math.cos(P.ang) * 0.3, ty = P.y + Math.sin(P.ang) * 0.3, tz = P.z + 1.0, dx = tx - T.x, dy = ty - T.y, dz = tz - T.z, l = Math.hypot(dx, dy, dz) || 1;
        if (l < 0.6) { catchIt(false); return; }
        T.vx = dx / l * B.back; T.vy = dy / l * B.back; T.x += T.vx * h; T.y += T.vy * h; T.z += dz / l * B.back * h;
        for (const e of G.enemies) { if (!e.alive || e.hidden || T.rhit.has(e)) continue; if (Math.hypot(e.x - T.x, e.y - T.y) < (e.r || 0.4) + 0.3 && T.z > e.z - 0.2 && T.z < e.z + e.h + 0.3) { T.rhit.add(e); hitFoe(e, true); } }
      }
    }
  }
  function tick(dt) {
    hintTick();
    if (RUN && RUN.on && RUN.stage >= 3 && !unlocked()) markUnlock();   // m63b: unlock BEFORE the has() gate (was unreachable)
    if (!has()) { if (P.m63out) { P.m63out = false; S.T = null; } S.chg = null; P.m63chg = 0; return; }
    stepThrow(dt);
    const canCharge = P.off === 'shield' && !P.m63out && P.shieldUp && P.raise > 0.5 && !G.finisher;
    if (canCharge && atkHeld()) { if (!S.chg) S.chg = { t: 0 }; S.chg.t += dt; }
    else if (S.chg) { const t = S.chg.t; S.chg = null; if (t >= B.chg0 + 0.05 && !P.m63out && P.off === 'shield') doThrow(cl((t - B.chg0) / (B.chgFull - B.chg0), 0, 1)); }
    P.m63chg = S.chg ? cl((S.chg.t - B.chg0) / (B.chgFull - B.chg0), 0, 1) : 0;
    if (P.m63chg >= 1 && !S.readyPing) { S.readyPing = true; try { SFX.play('glint', 0.7); } catch (e) { } cnt('full'); } if (!S.chg) S.readyPing = false;
  }
  poll('update', () => {
    if (typeof update !== 'function') return false; if (update._m63) return true;
    const _u = update;
    update = function (dt) { const r = _u.apply(this, arguments); try { if (G.state === 'play') tick(dt); } catch (e) { fail('tick', e); } return r; };
    cp(_u, update); update._m63 = 1; return true;
  });
  M.give = () => { P.mods.m63sh = 1; P.m63out = false; if (P.off !== 'shield') { P.off = 'shield'; P.swapT = 0; } return 1; };

  // ---------------- parry / bash ----------------
  poll('hurt', () => {
    if (typeof hurtPlayer !== 'function') return false; if (hurtPlayer._m63) return true;
    const _h = hurtPlayer;
    hurtPlayer = function (dmg, sx, sy, opt) {
      let tw = false, t0 = 0;
      try { if (M.k.parry && has() && P.shieldUp && !(opt && opt.noparry) && P.shieldT >= 0.22 && P.shieldT < B.parryW) { tw = true; t0 = P.shieldT; P.shieldT = 0.2; } } catch (e) { }
      const r = _h.apply(this, arguments);
      try { if (tw && P.shieldT === 0.2) P.shieldT = t0; if (tw && r === 'parry') cnt('wideParry');
        if (r === 'parry' && has() && M.k.parry) { if (!P.bash) P.bash = { t: 0.04, done: false }; S.fx.push({ k: 'pbash', t: G.t }); ach('m63bash'); cnt('parryBash'); } } catch (e) { fail('hurt', e); }
      return r;
    };
    cp(_h, hurtPlayer); hurtPlayer._m63 = 1; return true;
  });
  poll('dmg', () => {
    if (typeof damageEnemy !== 'function') return false; if (damageEnemy._m63) return true;
    const _d = damageEnemy;
    damageEnemy = function (e, dmg, o) {
      try { if (o && o.src === 'bash' && has()) { dmg *= B.bashMul; o.kb = Math.max(o.kb || 0, 5); if (e && e.alive) S.fx.push({ k: 'ring', x: e.x, y: e.y, z: e.z + e.h * 0.5, t: G.t }); cnt('bash'); } } catch (er) { }
      try { if (M.k.stag && e && e.alive && o && o.heavy && !o.dot && !(e.d && e.d.boss)) { const L = Math.hypot(o.dx || 0, o.dy || 0); if (L > 0.01) { e._m63kb = { x: o.dx / L, y: o.dy / L, t: G.t }; cnt('stag'); } } } catch (er) { }
      return _d.apply(this, arguments);
    };
    cp(_d, damageEnemy); damageEnemy._m63 = 1; return true;
  });

  // ---------------- drawing ----------------
  poll('sprites', () => {
    if (typeof collectSprites !== 'function') return false; if (collectSprites._m63) return true;
    const _cs = collectSprites;
    collectSprites = function () {
      const Sp = _cs.apply(this, arguments);
      try {
        if (!Sp || G.state !== 'play') return Sp;
        // m62b stagger read: heavy hits shove the sprite back ~0.25 tile and it settles in 0.2 s (draw only; the body never moves)
        if (M.k.stag) for (const e of G.enemies) { const kb = e._m63kb; if (!kb || !e.alive) continue; const a = G.t - kb.t; if (a > 0.2 || a < 0) { e._m63kb = null; continue; }
          const k = a < 0.04 ? a / 0.04 : Math.pow(1 - (a - 0.04) / 0.16, 2), off = 0.26 * k;
          let best = null, bd = 0.5; for (const s of Sp) { if (!s || s.ent !== 1 || s.add) continue; const q = Math.abs(s.x - e.x) + Math.abs(s.y - e.y); if (q < bd) { bd = q; best = s; } }
          if (best) { best.x += kb.x * off; best.y += kb.y * off; } }
        const T = S.T;
        if (T && artOK) {
          const fr = ((T.spin / (Math.PI / 16)) | 0) & 7, fast = T.ph === 'out' || T.t < 0.3;
          Sp.push({ tex: 'glow_w', x: T.x, y: T.y, z: T.z - 0.35, w: 1.0, h: 0.7, add: true, alpha: 0.35 + 0.25 * T.lvl, lit: false, shadow: false, tint: [GOLD[0], GOLD[1], GOLD[2], 1] });
          if (M.k.fx) S.ghosts.forEach((g, i) => { if (i === 0) return; Sp.push({ tex: 'm63_db', x: g.x, y: g.y, z: g.z - 0.25, w: 0.5, h: 0.5, lit: false, glow: 0.4, shadow: false, alpha: 0.45 / i }); });
          Sp.push({ tex: fast && (T.t * 30 | 0) % 2 ? 'm63_db' : 'm63_d' + fr, x: T.x, y: T.y, z: T.z - 0.25, w: 0.5, h: 0.5, lit: false, glow: 0.6, shadow: true });
          cnt('discDraw');
        }
      } catch (e) { fail('sprites', e); }
      return Sp;
    };
    cp(_cs, collectSprites); collectSprites._m63 = 1; return true;
  });
  const css = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  poll('world', () => {
    if (typeof drawSlashes !== 'function' || typeof project !== 'function') return false; if (drawSlashes._m63) return true;
    const _ds = drawSlashes;
    drawSlashes = function (ctx, cam) {
      const r = _ds.apply(this, arguments);
      try {
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'square';
        for (let i = S.fx.length - 1; i >= 0; i--) { const f = S.fx[i], a = G.t - f.t;
          if (f.k === 'pbash') { if (a > 0.3) S.fx.splice(i, 1); continue; }
          const life = f.k === 'ring' ? 0.32 : 0.18; if (a > life || a < 0) { S.fx.splice(i, 1); continue; }
          const pr = project(cam, f.x, f.y, f.z); if (!pr || pr.d < 0.3) continue; const k = a / life, sc = Math.min(3, 2.4 / pr.d);
          if (f.k === 'ping') { // metallic ping: 4-point star + ring
            const L = (f.big ? 16 : 10) * sc * (1 - k * 0.5); ctx.globalAlpha = 1 - k; ctx.fillStyle = '#ffffff';
            ctx.fillRect(Math.round(pr.x - L), Math.round(pr.y), Math.round(L * 2), Math.max(1, Math.round(2 * sc * (1 - k)))); ctx.fillRect(Math.round(pr.x), Math.round(pr.y - L * 0.8), Math.max(1, Math.round(2 * sc * (1 - k))), Math.round(L * 1.6));
            ctx.strokeStyle = css(GOLD, 1); ctx.lineWidth = Math.max(1, Math.round(2 * (1 - k))); ctx.beginPath(); ctx.ellipse(pr.x, pr.y, 4 + 18 * k * sc, (4 + 18 * k * sc) * 0.6, 0, 0, 6.283); ctx.stroke();
          } else { // bash impact rings
            for (let j = 0; j < 3; j++) { const kk = k * 1.3 - j * 0.15; if (kk <= 0 || kk >= 1) continue; ctx.globalAlpha = (1 - kk) * 0.9; ctx.strokeStyle = j === 1 ? '#ffffff' : css(GOLD, 1); ctx.lineWidth = Math.max(1, Math.round(3 * (1 - kk)));
              const rr = (6 + 40 * kk) * sc; ctx.beginPath(); ctx.ellipse(pr.x, pr.y, rr, rr * 0.55, 0, 0, 6.283); ctx.stroke(); } }
        }
        ctx.restore();
      } catch (e) { fail('world', e); }
      return r;
    };
    cp(_ds, drawSlashes); drawSlashes._m63 = 1; return true;
  });
  // charge glow on the held disc, catch flash, empty-hand reach, prompt
  poll('vm', () => {
    if (typeof drawViewModel !== 'function') return false; if (drawViewModel._m63) return true;
    const _dv = drawViewModel;
    drawViewModel = function (ctx) {
      const r = _dv.apply(this, arguments);
      try { if (has() && P.off === 'shield' && G.state === 'play') post(ctx); } catch (e) { fail('vm', e); }
      return r;
    };
    cp(_dv, drawViewModel); drawViewModel._m63 = 1; return true;
  });
  // charge glow + catch flash drawn in the held disc's own frame (hooked on WFX.shield, which gets the exact viewmodel transform)
  poll('wfx', () => {
    if (!window.WFX || typeof WFX.shield !== 'function') return false; if (WFX.shield._m63) return true;
    const _w = WFX.shield;
    WFX.shield = function (ctx, sx, sy, rot, sc, ex) { const r = _w.apply(this, arguments); try { if (has() && !P.m63out) local(ctx, sx, sy, rot, sc, ex); } catch (e) { fail('wfx', e); } return r; };
    cp(_w, WFX.shield); WFX.shield._m63 = 1; return true;
  });
  function local(ctx, sx, sy, rot, sc, ex) {
    const t = G.t, c = P.m63chg || 0, ca = t - S.catchT, cx = 80, cy = 95;
    if (!(S.chg && S.chg.t > 0.12) && !(ca >= 0 && ca < 0.25)) return;
    ctx.save(); ctx.translate(Math.round(sx), Math.round(sy)); ctx.rotate(rot); ctx.scale(sc * ex, sc); ctx.globalCompositeOperation = 'lighter';
    if (S.chg && S.chg.t > 0.12) {
      const k = Math.max(c, 0.15), pul = 0.6 + 0.4 * Math.sin(t * (10 + 16 * c));
      ctx.globalAlpha = 1; const g = ctx.createRadialGradient(cx, cy, 30, cx, cy, 104); g.addColorStop(0, css(GOLD, 0.05 * k)); g.addColorStop(0.72, css(GOLD, 0.45 * k * pul)); g.addColorStop(0.86, css(CRIM, 0.35 * k)); g.addColorStop(1, css(CRIM, 0));
      ctx.fillStyle = g; ctx.fillRect(cx - 108, cy - 112, 216, 224);
      ctx.strokeStyle = css(c >= 1 && !O('1') ? [255, 255, 255] : GOLD, 0.6 + 0.4 * k); ctx.lineWidth = c >= 1 ? 4 : 3; ctx.beginPath(); ctx.ellipse(cx, cy, 80, 94, 0, -Math.PI / 2, -Math.PI / 2 + 6.283 * Math.max(0.05, c)); ctx.stroke();
      if (M.k.fx) for (let i = 0; i < 14; i++) { const a = i * 0.449 + t * 2.4, d = (1 - ((t * 1.8 + i * 0.071) % 1)) * 50 + 82; ctx.globalAlpha = 0.6 + 0.4 * k; ctx.fillStyle = i & 1 ? '#ffe08a' : '#ff6070'; ctx.fillRect(Math.round(cx + Math.cos(a) * d) - 1, Math.round(cy + Math.sin(a) * d * 1.15) - 1, 3, 3); }
      if (c >= 1) { ctx.globalAlpha = 0.10 + 0.08 * Math.sin(t * 30); ctx.fillStyle = O('1') ? '#ffd060' : '#ffffff'; ctx.beginPath(); ctx.ellipse(cx, cy, 76, 90, 0, 0, 6.283); ctx.fill(); }
      cnt('chgDraw');
    }
    if (ca >= 0 && ca < 0.25 && O('1')) {   // m63o1: 8 pixel-snapped 3x3 gold ticks + a thin gold ring (no white disc, no soft ellipse)
      const k = ca / 0.25, lw = Math.max(1, Math.round(2 / sc));
      ctx.globalCompositeOperation = 'source-over';
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.3927, d = 84 + 46 * k; ctx.globalAlpha = 0.6 * (1 - k); ctx.fillStyle = i & 1 ? '#fff6d0' : '#ffe08a'; ctx.fillRect(Math.round(cx + Math.cos(a) * d) - 1, Math.round(cy + Math.sin(a) * d * 1.15) - 1, 3, 3); }
      ctx.globalAlpha = 0.85 * (1 - k); ctx.strokeStyle = css(GOLD, 1); ctx.lineWidth = lw; ctx.beginPath(); ctx.ellipse(cx, cy, Math.round(80 + 14 * k), Math.round(94 + 16 * k), 0, 0, 6.283); ctx.stroke(); cnt('catchDraw');
    } else if (ca >= 0 && ca < 0.25) { const k = ca / 0.25; ctx.globalAlpha = 1 - k; ctx.fillStyle = '#fff6d0';
      for (let i = 0; i < 12; i++) { const a = i * 0.5236; ctx.save(); ctx.translate(cx, cy); ctx.rotate(a); ctx.fillRect(78, -2, 20 + 60 * k, 4); ctx.restore(); }
      ctx.strokeStyle = css(GOLD, 1); ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(cx, cy, 80 + 40 * k, 94 + 46 * k, 0, 0, 6.283); ctx.stroke();
      ctx.globalAlpha = 0.5 * (1 - k); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(cx, cy, 76, 90, 0, 0, 6.283); ctx.fill(); cnt('catchDraw'); }
    ctx.restore();
  }
  function post(ctx) {
    if (M.k.hint && P.shieldUp && !P.m63out && !S.chg && S.hintN < 400 && typeof text === 'function') { S.hintN++; ctx.save(); ctx.globalAlpha = 0.85; const msg = PADON() ? 'HOLD R2: THROW' : 'HOLD ATTACK: THROW'; const hx = window.__m63m ? 252 : W / 2, ha = window.__m63m ? 'left' : 'center'; text(ctx, msg, hx, H * 0.62, '#ffd060', ha); ctx.restore(); }   // m63m: sit to the right of the raised disc so 'ATTACK' is not covered; ?m63m=0 restores centered
  }
  M.st = () => ({ on: M.on, k: M.k, n: M.n, err: M.err, has: has(), out: !!P.m63out, unl: unlocked(), art: artOK });
})();
