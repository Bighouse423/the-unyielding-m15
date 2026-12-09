// m63 - THE STARBREAKER: a throwable shield (owner t516u/t518u/t519u/t521u/t524u) + m62b stagger read.
// It upgrades the off-hand SHIELD you already switch to (Tab / 1-2 / Triangle): switching is unchanged.
//   Block: hold the off-hand button (RMB / K / L2). Bash: attack while blocking (unchanged). THROW: keep ATTACK held while blocking
//   to charge (glow builds), release to throw. It ricochets through up to 3 foes (4 at full charge), flies back, and you catch it.
//   No block while it is out. No mana. Wider perfect-parry window; a perfect parry reflects ANY projectile and bashes.
// Offered as a legendary pickup from stage 3 on; reaching stage 3 unlocks it for good (SAVE.unl.m63shield, additive).
// Switches: ?m63=0 all off | ?m63stag=0 heavy-hit stagger offset (m62b) | ?m63fx=0 extra throw/charge/catch FX
//   ?m63parry=0 no wider window / reflect-all / parry bash | ?m63offer=0 no guaranteed stage-3 offer | ?m63hint=0 no prompts
// BADASS PASS (design/badass-pass.md; owner t559u/t560u/t562u, whip untouched per t567): every shield throws (data table M63.SHIELDS),
//   real wall bounces, curved return, clean catch, thrown-only trails, upright Starbreaker skull. ?badass=0 = the m63 code path exactly.
//   Sub-flags: ?bdthrow=0 (wooden throw) ?bdwall=0 (bounces/curved return/clean catch -> old stepThrow) ?bdfeel=0 (throw/wall/catch hit-stop+shake)
//   ?bdtrail=0 (new trail; old 3 ghosts) ?bdskull=0 (old spinning-skull frames). Marked with  // [bd]
// m64c: optional row fields kb, hit, parryW, bashMul, blk, glow.add, vm, hudI, pingHex and hooks dmgMul/onHit/onThrow/onCatch/draw/local (used by m64c.js, the MYTHIC shields).
//   A row without them behaves exactly as m64a. Marked with  // [m64c]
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
  const FNDH_ = !/[?&]fndH=0(&|$)/.test(Q), FNDHRING_ = !FNDH_ || /[?&]fndHring=1(&|$)/.test(Q), FNDHTXT_ = FNDH_ ? 'bar' : 'ring';   // fndH: no on-shield charge ring unless ?fndHring=1; tips say 'bar'. ?fndH=0 = fndG
  const FNDHGLOW_ = !FNDH_ || !/[?&]fndHglow=0(&|$)/.test(Q);
  const FNDHAURA_ = FNDH_ && !/[?&]fndHaura=0(&|$)/.test(Q), FNDHIDLE_ = 0.75, fndHA = { aura: FNDHAURA_ };   // fndH: subtle idle aura in the shield's colour when not charging; charging ramps up from it (?fndHaura=0 off)   // fndH: ?fndHglow=0 drops the colour glow around the held shield while charging
  const FNDF_ = !/[?&]fndF=0(&|$)/.test(location.search), fizz = t => { try { window.FNDF && FNDF.fizzle && FNDF.fizzle(t); } catch (e) { } };   // fndF: a throw only fires from a FULL meter (t >= chgFull); an early release fizzles. ?fndF=0 = old behaviour
  // balance knobs (logged in reports/m63; M63.B is live-tunable for the measurement runs)
  const B = M.B = { dmg0: 36, dmgK: 30, decay: 0.85, bounce: 3, retFrac: 0.3, sp: 15, back: 19, range: 9, seek: 7, bashMul: 2, parryW: 0.30, chg0: 0.25, chgFull: 0.75 };
  const has = M.has = () => !!(P.mods && P.mods.m63sh);
  // [bd] ---------------- BADASS PASS: flags + data-driven shield table ----------------
  const BD = M.bd = { on: !z('badass') };
  for (const k of ['throw', 'wall', 'feel', 'trail', 'skull']) BD[k] = BD.on && !z('bd' + k);
  // Each shield is pure data. The highest-rank shield whose own() is true is the one in your hand. Epic shields later = M63.addShield({...}).
  //   stats: chg0/chgFull (s), dmg0+dmgK*charge, decay per foe, bounce foes (+bounceFull at full charge), walls (wall bounces), seek/range (tiles),
  //   sp0+spK*charge out speed, back speed, retFrac, stag (s), bank (x after a wall), lock (re-throw lockout s), spin0+spinK*charge, turn (rad/s), mana (clean catch)
  //   look: tex {pre,n,period,blur}, glow {col,a} or null (under the thrown disc), chg [col1,col2] (charge glow), spark {n,col,shake}, sfx {wall},
  //   trail {ghosts, col, col2, a (0..1, slightly transparent), life (s), w (tiles), add (additive?), fleck: 'wood'|'star'|null, fcols, rate}
  const SDEF = { rank: 2, chg0: 0.25, chgFull: 0.75, dmg0: 36, dmgK: 30, decay: 0.85, bounce: 3, bounceFull: 1, walls: 2, seek: 7, range: 9, sp0: 13, spK: 4, back: 19,
    retFrac: 0.3, stag: 0.55, bank: 1.15, lock: 0, spin0: 18, spinK: 14, turn: 9, mana: 4, hs: [0.045, 0.03, 0.06], whs: 0.02, catchHs: 0.03,
    tex: { pre: 'm63_d', n: 8, period: Math.PI / 2, blur: 'm63_db' }, glow: { col: [255, 208, 96], a: 0.35 }, chg: [[255, 208, 96], [232, 48, 72]],
    spark: { n: 14, col: [255, 220, 120], shake: 1.6 }, trail: { ghosts: 3, col: [255, 216, 110], col2: [232, 48, 72], a: 0.6, life: 0.18, w: 0.22, add: true, fleck: 'star', fcols: [[255, 224, 138], [255, 96, 112]], rate: 90 } };
  const SH = M.SHIELDS = [];
  const addShield = M.addShield = d => { const o = Object.assign({}, SDEF, d); o.trail = Object.assign({}, SDEF.trail, d.trail || {}); o.spark = Object.assign({}, SDEF.spark, d.spark || {});
    const i = SH.findIndex(x => x.id === o.id); if (i >= 0) SH[i] = o; else SH.push(o); SH.sort((a, b) => b.rank - a.rank); return o; };
  addShield({ id: 'wood', name: 'SHIELD', rank: 1, own: () => BD.throw,
    chg0: 0.35, chgFull: 0.95, dmg0: 22, dmgK: 14, decay: 0.80, bounce: 1, bounceFull: 1, walls: 1, seek: 4, range: 7, sp0: 11, spK: 3, back: 15, retFrac: 0.25,
    stag: 0.35, bank: 1.10, lock: 0.30, spin0: 14, spinK: 8, turn: 6, mana: 2, hs: [0.03, 0.03, 0.03],
    tex: { pre: 'bd_wood_', n: 16, period: Math.PI * 2, blur: null }, glow: null, chg: [[224, 176, 112], [150, 92, 40]],
    spark: { n: 10, col: [200, 160, 110], shake: 1.2 }, trail: { ghosts: 2, col: [170, 120, 70], col2: [96, 64, 40], a: 0.5, life: 0.14, w: 0.2, add: false, fleck: 'wood', fcols: [[200, 160, 110], [120, 80, 44]], rate: 70 } });
  addShield({ id: 'm63shield', name: 'THE STARBREAKER', rank: 2, own: has });
  const cur = M.cur = () => { for (const d of SH) { try { if (d.own()) return d; } catch (e) { } } return null; };
  const curT = () => BD.on ? cur() : null;   // null = the old m63 path (Starbreaker only, M63.B)
  M.curT = curT; const SIDS = M.shieldIds = new Set(['m63shield']);   // [m64c] item ids whose reward card reads SHIELD
  // hit-stop budget for the new hit-stops: at most 0.22 s of added freeze per rolling 1.0 s (badass-pass.md §2)
  const HSQ = []; M.hsUsed = () => { const t = performance.now(); while (HSQ.length && t - HSQ[0][0] > 1000) HSQ.shift(); let u = 0; for (const h of HSQ) u += h[1]; return u; };
  const hstop = M.hstop = v => { if (!BD.feel) return; const cur0 = G.hitstop || 0; if (v <= cur0) return; const add = Math.min(v - cur0, Math.max(0, 0.22 - M.hsUsed())); if (add <= 0.001) { cnt('hsCut'); return; } HSQ.push([performance.now(), add]); G.hitstop = cur0 + add; };
  const GOLD = [255, 208, 96], CRIM = [232, 48, 72], GOLD0 = GOLD, CRIM0 = CRIM;

  // ---------------- pixel art (generated, crisp, game palette) ----------------
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const hexc = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  // front face: a gothic Bighouse buckler - blackened iron with engraved spokes, a riveted gold rim, a thin dark-silver bevel
  // and the Baron's crimson skull sigil (violet eye-glow) at the boss. Spins with the throw. (No concentric tricolour rings, no star.)
  const SKULL = ['...#####...', '.#########.', '###########', '##ooo#ooo##', '##ooo#ooo##', '###########', '.####.####.', '..#######..', '..#.#.#.#..', '..#######..'];
  function discFace(S, squash, spin, blur, up) {   // [bd] up: the skull stays upright while the rim spins (Art Director note)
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
        if (blur && !up) { if (r < 0.30) col = r < 0.12 ? hexc('#ff6070') : tone('#e83048', '#a8142a', '#5a0814'); }
        else { const su = up ? u : ru, sv = up ? v : rv, bx = Math.floor((su + 0.33) / 0.66 * 11), by = Math.floor((sv + 0.30) / 0.60 * 10), row = SKULL[by];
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
    for (let i = 0; i < 8; i++) toTex('m63_d' + i, discFace(48, 0.62, i * Math.PI / 16, false, BD.skull));
    toTex('m63_db', discFace(48, 0.62, 0, true, BD.skull));
    if (BD.throw && !woodArt()) return false;   // [bd] wooden thrown frames come from the real shield face art
    artOK = true; cnt('art'); return true;
  }
  // [bd] the thrown wooden shield = the held brown back (vm_shield_in), 16 spin frames seen edge-on like the Starbreaker disc (squash 0.62). Gold front trim is intended to go away. No new palette. [m64e] AD addendum.
  function woodArt() {
    const im = Engine.imgs.vm_shield_in; if (!im || !im.width) return false;
    for (let i = 0; i < 16; i++) { const c = cv(48, 48), x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.translate(24, 24); x.scale(1, 0.62); x.rotate(i * Math.PI / 8);
      const h = 44, w = Math.round(h * im.width / im.height); x.drawImage(im, -w / 2, -h / 2, w, h); toTex('bd_wood_' + i, c); }
    const hd = cv(im.width, im.height), hx = hd.getContext('2d'); hx.globalAlpha = 0.35; hx.drawImage(im, 0, 0); Engine.imgs.bd_wood_hudout = hd; cnt('woodArt'); return true;
  }
  poll('art', art);
  // m63h: resting shield hand (both shields) uses the same gauntlet frame as the raised pose (vm_ls3d frame 1), so the cuff runs square into
  // the forearm like it does when raised (frame 0, the m9l/m9m idle re-bake, met the vambrace at a kink; owner t530). Frame 0 is never picked now,
  // so m9l/m9m stand down on their own. Hand art untouched. ?m63joint=0 = old idle fist.
  poll('joint', () => { if (typeof H3D === 'undefined' || !H3D.vm_ls3d) return false; if (M.k.joint) { H3D.vm_ls3d.frames[0].k = 99; cnt('joint'); } return true; });
  M.sn = () => { if (BD.on && P.m63out && S.T) return 'm63_none';   // [bd] any thrown shield leaves the arm (lockout keeps it shown)
    { const Kv = curT(); if (Kv && Kv.vm && Engine.imgs[Kv.vm]) return Kv.vm; }   // [m64c] per-row held plate
    return !has() ? 'vm_shield_in' : ((P.m63out && !BD.on) ? 'm63_none' : (artOK ? 'm63_in' : 'vm_shield_in')); };
  M.hud = () => { if (BD.on && !has()) return S.T && Engine.imgs.bd_wood_hudout ? Engine.imgs.bd_wood_hudout : null;
    { const Kh = curT(); if (Kh && Kh.hudI && Engine.imgs[Kh.hudI]) return (P.m63out && S.T && Engine.imgs[Kh.hudI + 'out']) || Engine.imgs[Kh.hudI]; }   // [m64c]
    return has() && artOK ? (P.m63out && (!BD.on || S.T) ? Engine.imgs.m63_hudout : Engine.imgs.m63_hud) : null; };
  M.refl = p => has() && M.k.parry;

  // ---------------- unlock + pickup ----------------
  const DEBUGRUN = /[?&](stage|kit|depth)=/.test(Q);
  const unlocked = M.unlocked = () => { try { return !!(SAVE && SAVE.unl && SAVE.unl.m63shield); } catch (e) { return false; } };
  function markUnlock() {
    try { if (unlocked() || !RUN || !RUN.on || RUN.stage < 3 || !SAVE) return; SAVE.unl = SAVE.unl || {}; SAVE.unl.m63shield = 1; if (!DEBUGRUN && typeof writeSave === 'function') writeSave(); cnt('unlock');
      if (M.k.hint) hintQ('NEW WEAPON UNLOCKED', 'THE STARBREAKER can now be found', 2.6); } catch (e) { fail('unlock', e); }
  }
  const PADON = () => typeof PAD !== 'undefined' && PAD.connected;
  const prompt = () => FNDF_ ? (PADON() ? `Hold L2 to block. Hold R2 until the ${FNDHTXT_} is full, then let go to THROW` : `Hold RMB/K to block. Hold LMB/J until the ${FNDHTXT_} is full, then let go to THROW`) : (PADON() ? 'Hold L2 to block - keep R2 held to charge, release to THROW' : 'Hold RMB/K to block - keep LMB/J held to charge, release to THROW');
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
    text = function (ctx, str) { try { if (typeof str === 'string' && G.state === 'pick' && M12.card && SIDS.has(M12.card.id)) { if (str === 'SWORD') { arguments[1] = 'SHIELD'; cnt('cardFix'); } else if (/^replaces (sword|whip|ranged)$/.test(str)) arguments[1] = 'replaces shield'; } } catch (e) { } return _t.apply(this, arguments); };
    cp(_t, text); text._m63 = 1; return true;
  });
  // m63b: saves that already reached stage 3 before m63 existed get it unlocked on load (additive)
  const legacyUnlock = M.legacyUnlock = () => { try { if (unlocked() || typeof SAVE === 'undefined' || !SAVE || !SAVE.best || !(SAVE.best.stage >= 3)) return false; SAVE.unl = SAVE.unl || {}; SAVE.unl.m63shield = 1; if (!DEBUGRUN && typeof writeSave === 'function') writeSave(); cnt('unlockOld'); return true; } catch (e) { fail('legacy', e); return false; } };
  poll('legacy', () => { if (typeof SAVE === 'undefined') return false; legacyUnlock(); return true; });
  const ITEM = { id: 'm63shield', kind: 'WEAPON', r: 'legendary', name: 'THE STARBREAKER', icon: 'ic_m63shield', slot: 'shield',
    desc: FNDF_ ? `Replaces your shield. While blocking, hold ATTACK until the ${FNDHTXT_} is full, then let go to THROW: it ricochets through 3 foes (4 at full charge) and returns. Wider parry; parries reflect any shot and bash.` : `Replaces your shield. While blocking, hold ATTACK to charge and release to THROW: it ricochets through 3 foes (4 at full charge) and returns. Wider parry; parries reflect any shot and bash.`,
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
  const S = M.S = { chg: null, T: null, fx: [], ghosts: [], hintN: 0, catchT: -9, throwT: -9, readyPing: false, trail: [], lockT: -9, blockLock: -9, offT: -9, offWas: false, catchBig: 1, fl: 0 };   // [bd] trail..fl
  const atkHeld = () => !!(MB[0] || K.KeyJ || (typeof PAD !== 'undefined' && PAD.r2));
  const solidAt = (x, y, zz) => { const c = cellAt(x, y); return c < 0 || SOLID[c] || FH[c] > zz; };
  function ping(x, y, zz, big, noring, K) { const ph = K && K.pingHex; S.fx.push({ k: 'ping', x, y, z: zz, t: G.t, big, noring, col: ph }); if (S.fx.length > 24) S.fx.shift(); try { const sc = ph ? K.spark.col : null; sparks(x, y, zz, big ? 18 : 10, sc ? RGB(sc[0], sc[1], sc[2]) : RGB(255, 220, 120)); SFX.play('glint', big ? 0.9 : 0.6); } catch (e) { } }   // [m64c] K.pingHex: row colour, normal blend
  // m63b: the disc only seeks foes it can actually fly to (sampled path at disc height, not just eye LOS) - ?m63los=0 -> m63a
  const pathClear = (x, y, zz, e) => { if (!M.k.los) return true; const ez = Math.max(zz, e.z + e.h * 0.55), dx = e.x - x, dy = e.y - y, L = Math.hypot(dx, dy), n = Math.max(1, Math.ceil(L / 0.2));
    for (let i = 1; i < n; i++) { const f = i / n, px = x + dx * f, py = y + dy * f; if (Math.hypot(e.x - px, e.y - py) < (e.r || 0.4)) break; if (solidAt(px, py, zz + (ez - zz) * f)) return false; } return true; };
  function nextTarget(x, y, hit, zz, seek, cone) {   // [bd] seek: tier radius; cone: {a, w} = only foes within +-w of heading a
    let best = null, bd = seek || B.seek;
    for (const e of G.enemies) { if (!e.alive || e.hidden || hit.has(e) || e.intangible) continue; const d = Math.hypot(e.x - x, e.y - y); if (cone && Math.abs(angDiff(Math.atan2(e.y - y, e.x - x), cone.a)) > cone.w) continue; if (d < bd && (typeof losTo !== 'function' || losTo(x, y, e.x, e.y)) && pathClear(x, y, zz == null ? P.z + 1 : zz, e)) { bd = d; best = e; } }
    return best;
  }
  function doThrow(lvl, K) {   // [bd] K = shield row (null = old path)
    const a = P.ang, pz = P.z + 1.0;
    if (K) return doThrowBD(lvl, K);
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
    if (S.T && S.T.K) return hitFoeBD(e, ret);   // [bd]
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
    if (S.T && S.T.K && BD.wall) return stepThrowBD(dt);   // [bd]
    const T = S.T; if (!T) return; const B = T.K ? T.KB : M.B; T.t += dt; T.spin += dt * 26;   // [bd] ?bdwall=0 keeps this path with the row's numbers
    if (G.state !== 'play' || T.t > 4.5) { catchIt(G.state !== 'play'); return; }
    S.ghosts.unshift({ x: T.x, y: T.y, z: T.z, f: T.spin }); if (S.ghosts.length > 3) S.ghosts.pop();
    const steps = Math.max(1, Math.ceil(Math.hypot(T.vx, T.vy) * dt / 0.12)), h = dt / steps;
    for (let s = 0; s < steps && S.T; s++) {
      if (T.ph === 'out') {
        if (T.tgt && M.k.los && (T.chk += h) > 0.08) { T.chk = 0; if (T.tgt.alive && !T.tgt.hidden && !pathClear(T.x, T.y, T.z, T.tgt)) { const nt = T.hits < T.max ? nextTarget(T.x, T.y, T.hit, T.z, B.seek) : null; if (nt) T.tgt = nt; else { T.ph = 'back'; T.tgt = null; cnt('noPath'); continue; } } }
        if (T.tgt) { if (!T.tgt.alive || T.tgt.hidden) T.tgt = null; else { const dx = T.tgt.x - T.x, dy = T.tgt.y - T.y, l = Math.hypot(dx, dy) || 1; T.vx = dx / l * B.sp; T.vy = dy / l * B.sp; T.z += ((T.tgt.z + T.tgt.h * 0.55) - T.z) * Math.min(1, h * 10); } }
        const nx = T.x + T.vx * h, ny = T.y + T.vy * h;
        if (solidAt(nx, ny, T.z)) {
          ping(T.x, T.y, T.z, false); T.walls++; const nt = T.hits < T.max && (!M.k.los || T.walls < 2) ? nextTarget(T.x, T.y, T.hit, T.z, B.seek) : null; cnt('wall');
          if (nt) T.tgt = nt; else { T.ph = 'back'; T.tgt = null; continue; }
          if (solidAt(T.x + Math.sign(T.vx) * 0.12, T.y, T.z)) T.vx = -T.vx; if (solidAt(T.x, T.y + Math.sign(T.vy) * 0.12, T.z)) T.vy = -T.vy; continue;
        }
        T.x = nx; T.y = ny; T.d += B.sp * h;
        for (const e of G.enemies) {
          if (!e.alive || e.hidden || T.hit.has(e)) continue;
          if (Math.hypot(e.x - T.x, e.y - T.y) < (e.r || 0.4) + 0.32 && T.z > e.z - 0.2 && T.z < e.z + e.h + 0.3) {
            T.hit.add(e); hitFoe(e, false); T.hits++; T.d = 0;
            const nt = T.hits < T.max ? nextTarget(T.x, T.y, T.hit, T.z, B.seek) : null;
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
  // [bd] ================= BADASS PASS: throw for every shield, wall bounces, curved return, clean catch =================
  const offHeld = () => !!(MB[2] || K.KeyK || (typeof PAD !== 'undefined' && PAD.l2) || (M.qk && (K.KeyF || K.KeyC || K.KeyL || MB[1])));   // [m64c] M.qk: + game.js quickShield keys
  const rot = (vx, vy, a) => { const c = Math.cos(a), s = Math.sin(a); return [vx * c - vy * s, vx * s + vy * c]; };
  function doThrowBD(lvl, K) {
    const a = P.ang, pz = P.z + 1.0, sp = K.sp0 + K.spK * lvl;
    let x = P.x + Math.cos(a) * 0.5, y = P.y + Math.sin(a) * 0.5; if (solidAt(x, y, pz)) { x = P.x; y = P.y; }   // hugging a wall: start from the body
    S.T = { K, KB: { sp, back: K.back, range: K.range, seek: K.seek }, ph: 'out', x, y, z: pz, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, sp, sp0: sp, d: 0, t: 0, lvl, hits: 0,
      max: K.bounce + (lvl >= 0.95 ? K.bounceFull : 0), hit: new Set(), rhit: new Set(), tgt: null, tt: 0, spin: 0, spinR: K.spin0 + K.spinK * lvl, spinMax: K.spin0 + K.spinK * lvl,
      walls: 0, wb: 0, wmax: Math.min(3, K.walls), wt: [], grace: 0, chk: 0, lx: x, ly: y, bt: 0, phase: false, bank: 0, flk: 0 };
    { let best = null, bs = 1e9; for (const e of G.enemies) { if (!e.alive || e.hidden || e.intangible) continue; const dx = e.x - P.x, dy = e.y - P.y, d = Math.hypot(dx, dy); if (d > K.range || d < 0.3) continue;
        const da = Math.abs(angDiff(Math.atan2(dy, dx), a)); if (da > 0.38 || (typeof losTo === 'function' && !losTo(P.x, P.y, e.x, e.y)) || !pathClear(P.x, P.y, pz, e)) continue; const sc = d * (1 + da * 3); if (sc < bs) { bs = sc; best = e; } }
      if (best) S.T.tgt = best; }
    P.m63out = true; P.shieldUp = false; P.shieldKick = 1; S.throwT = G.t; S.trail.length = 0; S.ghosts.length = 0; G.shake += 2 + 2 * lvl;
    try { SFX.play('swingH', 0.9); if (lvl > 0.9) SFX.play('glint', 0.8); rumbleFx && rumbleFx('parry'); } catch (e) { }
    cnt('throw'); cnt('throw_' + K.id); M.last = { lvl: +lvl.toFixed(2), max: S.T.max, id: K.id, walls: S.T.wmax };
    if (K.onThrow) try { K.onThrow(S.T); } catch (e) { fail('onThrow', e); }   // [m64c]
  }
  function hitFoeBD(e, ret) {
    const T = S.T, K = T.K, base = K.dmg0 + K.dmgK * T.lvl, bank = !ret && BD.wall && T.wb > 0;
    let dmg = ret ? base * K.retFrac : base * Math.pow(K.decay, T.hits); if (bank) dmg *= K.bank;
    if (K.dmgMul) try { dmg *= K.dmgMul(e, T, ret); } catch (er) { fail('dmgMul', er); }   // [m64c]
    const L = Math.hypot(T.vx, T.vy) || 1, boss = e.d && e.d.boss;
    damageEnemy(e, dmg, { dx: T.vx / L, dy: T.vy / L, dz: 0.3, kb: boss ? 0 : (ret ? 1.5 : (K.kb != null ? K.kb : 3.4)), heavy: !ret, src: 'm63', col: K.hit || '#ffd060', m63id: K.id });   // [m64c] K.kb, K.hit
    if (K.onHit) try { K.onHit(e, T, ret, dmg); } catch (er) { fail('onHit', er); }   // [m64c]
    if (!ret && e.alive && !boss) { e.stagger = Math.max(e.stagger || 0, K.stag); e.state = 'stagger'; e.st = 0; e.atk = null; }
    if (!ret) { if (BD.feel) hstop(T.hits === 0 ? (T.lvl >= 0.95 ? K.hs[2] : K.hs[0]) : K.hs[1]); else G.hitstop = Math.max(G.hitstop || 0, 0.035); }
    if (bank) { T.bank++; try { dmgNum(e.x, e.y, e.z + e.h + 0.35, 'BANK SHOT', '#ffd060'); } catch (er) { } cnt('bank'); }
    ping(e.x - T.vx / L * 0.3, e.y - T.vy / L * 0.3, T.z, !ret, true, K); M.dmgLog = (M.dmgLog || 0) + dmg; cnt(ret ? 'retHit' : 'hit');
    (M.hitLog = M.hitLog || []).push({ id: e.id || e.type, ret, wb: T.wb, dmg: Math.round(dmg) }); if (M.hitLog.length > 40) M.hitLog.shift();
  }
  function catchBD(silent, missed) {
    const T = S.T, K = T && T.K; S.T = null; P.m63out = false; S.trail.length = 0;
    if (missed) { S.blockLock = G.t + 0.5; cnt('missCatch'); return; }   // 3.5 s cap: back on the arm silently, 0.5 s no block
    if (silent) return;
    const clean = BD.wall && (offHeld() || G.t - S.offT <= 0.18);
    P.shieldKick = 1; S.catchT = G.t; S.catchBig = clean ? 1.2 : 1;
    if (clean) {
      P.raise = 1; P.shieldUp = true; P.shieldT = 0; P.mana = Math.min(P.maxmana, P.mana + K.mana); G.shake += 3.5; hstop(K.catchHs);
      try { SFX.play('block', 0.9); SFX.play('glint', 0.7); rumbleFx && rumbleFx('block'); } catch (e) { } cnt('cleanCatch');
    } else {
      G.shake += 2.5; S.lockT = G.t + K.lock;
      try { SFX.play('block', 0.9); SFX.play('glint', 0.5); rumbleFx && rumbleFx('block'); } catch (e) { } cnt('catch');
    }
    if (T && T.hits >= 4 && has()) ach('m63ricochet');
    M.lastCatch = { clean, t: +T.t.toFixed(2), hits: T.hits, wb: T.wb, bank: T.bank };
    if (K && K.onCatch) try { K.onCatch(clean, T); } catch (e) { fail('onCatch', e); }   // [m64c]
  }
  function wallFx(T, x, y) {
    const K = T.K, sp = K.spark; S.fx.push({ k: 'ping', x, y, z: T.z, t: G.t, big: false, noring: true, col: K.pingHex }); if (S.fx.length > 24) S.fx.shift();   // [m64c] col
    try { sparks(x, y, T.z, sp.n, RGB(sp.col[0], sp.col[1], sp.col[2])); if (K.id === 'wood') dust(x, y, T.z - 0.6, 4); SFX.play('clink', 0.7); SFX.play('block', 0.35); } catch (e) { }
    G.shake += sp.shake; hstop(K.whs);
    try { hitCracked(x, y); } catch (e) { }
  }
  function stepThrowBD(dt) {
    const T = S.T, K = T.K; T.t += dt;
    if (K.spinFn) K.spinFn(T, dt); else { if (T.ph === 'back') { T.spinR = Math.min(T.spinMax, T.spinR + T.spinMax * dt / 0.2); } T.spin += dt * T.spinR; }   // [m64c] K.spinFn: row-owned spin
    if (G.state !== 'play' || T.t > 3.5) { catchBD(G.state !== 'play', G.state === 'play'); return; }
    S.ghosts.unshift({ x: T.x, y: T.y, z: T.z, f: T.spin }); if (S.ghosts.length > K.trail.ghosts + 1) S.ghosts.pop();
    const spd = Math.hypot(T.vx, T.vy) || 1, steps = Math.max(1, Math.ceil(Math.max(spd, K.back) * dt / 0.1)), h = dt / steps;
    for (let s = 0; s < steps && S.T; s++) {
      if (T.ph === 'out') {
        if (solidAt(T.x, T.y, T.z)) {   // a door closed on it / moving floor: snap to the last free point, else phase home
          if (!solidAt(T.lx, T.ly, T.z)) { T.x = T.lx; T.y = T.ly; cnt('snapFree'); } else { T.ph = 'back'; T.tgt = null; cnt('stuckBack'); continue; } }
        T.grace -= h; T.tt += h;
        if (T.tgt && (!T.tgt.alive || T.tgt.hidden || T.tt > 1.2)) T.tgt = null;
        if (T.tgt && M.k.los && (T.chk += h) > 0.08) { T.chk = 0; if (!pathClear(T.x, T.y, T.z, T.tgt)) {
            if (T.wb < T.wmax) { T.tgt = null; cnt('noPathFly'); }   // walls left: fly on and bounce instead of aborting
            else { const nt = T.hits < T.max ? nextTarget(T.x, T.y, T.hit, T.z, K.seek) : null; if (nt) { T.tgt = nt; T.tt = 0; } else { T.ph = 'back'; T.tgt = null; cnt('noPath'); continue; } } } }
        if (!T.tgt && T.wb > 0 && T.grace <= 0 && T.hits < T.max && (T.chk += h) > 0.06) { T.chk = 0; const nt = nextTarget(T.x, T.y, T.hit, T.z, K.seek, { a: Math.atan2(T.vy, T.vx), w: Math.PI / 3 }); if (nt) { T.tgt = nt; T.tt = 0; cnt('reacq'); } }
        if (T.tgt && T.grace <= 0) {   // turn-rate homing (curves; tighter when close so it never orbits)
          const dx = T.tgt.x - T.x, dy = T.tgt.y - T.y, d = Math.hypot(dx, dy) || 1, da = angDiff(Math.atan2(dy, dx), Math.atan2(T.vy, T.vx)), mx = K.turn * (1 + 2 / Math.max(0.35, d)) * h;
          [T.vx, T.vy] = rot(T.vx, T.vy, cl(da, -mx, mx)); T.z += ((T.tgt.z + T.tgt.h * 0.55) - T.z) * Math.min(1, h * 10);
        }
        const nx = T.x + T.vx * h, ny = T.y + T.vy * h;
        if (solidAt(nx, ny, T.z)) {   // axis-normal reflection off the grid
          const hx = solidAt(nx, T.y, T.z), hy = solidAt(T.x, ny, T.z), ovx = T.vx, ovy = T.vy;
          if (hx && !hy) T.vx = -T.vx; else if (hy && !hx) T.vy = -T.vy; else { T.vx = -T.vx; T.vy = -T.vy; cnt('cornerKick'); }
          if (T.vx !== ovx) T.x -= Math.sign(ovx) * 0.02; if (T.vy !== ovy) T.y -= Math.sign(ovy) * 0.02;
          if (solidAt(T.x, T.y, T.z)) { T.x = T.lx; T.y = T.ly; }
          const ns = Math.max(T.sp * 0.92, 0.8 * T.sp0); T.sp = ns; const L = Math.hypot(T.vx, T.vy) || 1; T.vx = T.vx / L * ns; T.vy = T.vy / L * ns;
          T.spinR *= 0.85; T.d = Math.max(0, T.d - 3); T.walls++; T.tgt = null; T.grace = 0.10; T.chk = 0;
          T.wt.push(T.t); while (T.wt.length && T.t - T.wt[0] > 0.15) T.wt.shift();
          wallFx(T, nx, ny); cnt('wall');
          (M.wallLog = M.wallLog || []).push({ t: +T.t.toFixed(3), x: +T.x.toFixed(3), y: +T.y.toFixed(3), vin: [+ovx.toFixed(2), +ovy.toFixed(2)], vout: [+T.vx.toFixed(2), +T.vy.toFixed(2)], hx, hy }); if (M.wallLog.length > 60) M.wallLog.shift();
          if (T.wt.length >= 3) { T.ph = 'back'; cnt('pocket'); continue; }
          if (T.wb >= T.wmax) { T.ph = 'back'; cnt('wallOut'); continue; }
          T.wb++; cnt('bounce');
          continue;
        }
        T.lx = T.x; T.ly = T.y; T.x = nx; T.y = ny; T.d += T.sp * h;
        for (const e of G.enemies) {
          if (!e.alive || e.hidden || T.hit.has(e)) continue;
          if (Math.hypot(e.x - T.x, e.y - T.y) < (e.r || 0.4) + 0.32 && T.z > e.z - 0.2 && T.z < e.z + e.h + 0.3) {
            T.hit.add(e); hitFoeBD(e, false); T.hits++; T.d = 0; T.sp *= 0.95; const L = Math.hypot(T.vx, T.vy) || 1; T.vx = T.vx / L * T.sp; T.vy = T.vy / L * T.sp;
            const nt = T.hits < T.max ? nextTarget(T.x, T.y, T.hit, T.z, K.seek) : null;
            if (nt) { T.tgt = nt; T.tt = 0; } else { T.ph = 'back'; T.tgt = null; }
            break;
          }
        }
        if (T.ph === 'out' && T.d > K.range && !T.tgt) T.ph = 'back';
      } else {   // curved boomerang return, phases through walls (shown), never bounces, never banks
        T.bt += h;
        const tx = P.x + Math.cos(P.ang) * 0.3, ty = P.y + Math.sin(P.ang) * 0.3, tz = P.z + 1.0, dx = tx - T.x, dy = ty - T.y, dz = tz - T.z, l = Math.hypot(dx, dy, dz) || 1, lh = Math.hypot(dx, dy) || 1;
        if (l < 0.6) { catchBD(false, false); return; }
        const sp = K.back * Math.min(1, 0.6 + 0.4 * T.bt / 0.25);
        let hx0 = Math.atan2(T.vy, T.vx); const da = angDiff(Math.atan2(dy, dx), hx0), mx = (T.bt > 0.6 ? 99 : 8 * (1 + 2 / Math.max(0.35, lh))) * h;
        hx0 += cl(da, -mx, mx); T.vx = Math.cos(hx0) * sp; T.vy = Math.sin(hx0) * sp;
        T.x += T.vx * h; T.y += T.vy * h; T.z += dz / l * sp * h;
        const inW = solidAt(T.x, T.y, T.z); if (inW !== T.phase) { T.phase = inW; try { dust(T.x, T.y, T.z - 0.6, 5); } catch (e) { } if (inW) cnt('phase'); }
        for (const e of G.enemies) { if (!e.alive || e.hidden || T.rhit.has(e)) continue; if (Math.hypot(e.x - T.x, e.y - T.y) < (e.r || 0.4) + 0.3 && T.z > e.z - 0.2 && T.z < e.z + e.h + 0.3) { T.rhit.add(e); hitFoeBD(e, true); } }
      }
    }
    if (S.T) { if (!(K.draw && window.M64F && M64F.k.ghost && M64F.skip(S.trail, T))) S.trail.push({ x: T.x, y: T.y, z: T.z, t: G.t, ph: T.phase, seg: T.wb + (T.ph === 'back' ? 100 : 0), f: T.spin });   /* [m64f] epics: no duplicate points from zero-movement updates (they pushed the real path out of the 40-point trail) */   /* [m64c] seg = bounce count (T.wb++) + turnaround (T.ph='back'), f = spin */ /* disc centre (sprite z is its bottom) */ const m64g = window.M64D && M64D.k.ghost && K.draw; while (S.trail.length > 1 && (m64g ? M64D.trim(S.trail, T) : G.t - S.trail[0].t > K.trail.life)) S.trail.shift();   /* [m64d] QA#5: epics trim by path length */ if (S.trail.length > (m64g && window.M64F && M64F.k.ghost ? M64F.tmax : 40)) S.trail.shift();   /* [m64f] epics: room for 144/240 Hz */ if (BD.trail && M.k.fx) flecks(T, dt); }
  }
  function flecks(T, dt) {   // thrown-only trail particles, <= 24 alive per throw
    const tr = T.K.trail; if (!tr.fleck) return; T.flk += tr.rate * dt; S.fl = S.fl.filter ? S.fl : [];
    S.fl = S.fl.filter(p => p.life > 0);
    while (T.flk >= 1) { T.flk -= 1; if (S.fl.length >= 24) continue; const c = tr.fcols[(Math.random() * tr.fcols.length) | 0], col = RGB(c[0], c[1], c[2]);
      const p = tr.fleck === 'wood' ? { k: 'dust', x: T.x + R(-0.08, 0.08), y: T.y + R(-0.08, 0.08), z: T.z + R(-0.08, 0.08), vx: R(-0.8, 0.8), vy: R(-0.8, 0.8), vz: R(-0.4, 0.4), size: R(0.03, 0.05), col, life: R(0.08, 0.14) }
        : { k: 'spark', x: T.x + R(-0.06, 0.06), y: T.y + R(-0.06, 0.06), z: T.z + R(-0.06, 0.06), vx: R(-0.6, 0.6), vy: R(-0.6, 0.6), vz: R(0, 0.8), size: 0.022, col, life: R(0.10, tr.life) };
      try { addP(p); S.fl.push(p); } catch (e) { } }
  }
  function tickBD(dt, K) {
    const oh = offHeld(); if (oh && !S.offWas) S.offT = G.t; S.offWas = oh;
    if (P.off !== 'shield' && !S.T) { S.chg = null; P.m63chg = 0; }
    stepThrow(dt);
    if (!S.T) P.m63out = G.t < S.blockLock;   // dropped catch: 0.5 s no block (shield stays drawn)
    const canCharge = P.off === 'shield' && !P.m63out && P.shieldUp && P.raise > 0.5 && !G.finisher;
    if (canCharge && atkHeld()) { if (!S.chg) S.chg = { t: 0 }; S.chg.t += dt; }
    else if (S.chg) { const t = S.chg.t; S.chg = null; if (FNDF_ && t < K.chgFull) { fizz(t); } else if (t >= (window.M64H && M64H.k.tap ? M64H.tapMin : K.chg0 + 0.05) && !P.m63out && P.off === 'shield' && G.t >= S.lockT)   /* [m64h] PT#2: a quick tap throws a short low-power toss (min hold 0.06 s, was chg0+0.05 = 0.30-0.40 s) (?m64htap=0) */ doThrow(cl((t - K.chg0) / (K.chgFull - K.chg0), 0, 1), K); }
    P.m63chg = S.chg ? cl((S.chg.t - K.chg0) / (K.chgFull - K.chg0), 0, 1) : 0;
    if (P.m63chg >= 1 && !S.readyPing) { S.readyPing = true; try { SFX.play('glint', 0.7); } catch (e) { } cnt('full'); } if (!S.chg) S.readyPing = false;
  }
  M.throwNow = (lvl) => { const K = curT(); if (!K || P.m63out) return false; doThrow(lvl == null ? 1 : lvl, K); return true; };   // test hook
  function drawDiscBD(Sp, T) {
    if (window.M64D && M64D.disc && !T._m64in) return M64D.disc(Sp, T, drawDiscBD);   // [m64d] arm release/catch, 144 Hz interp (?m64drel/catch/interp=0)
    const K = T.K, tx = K.tex, fr = (((T.spin / (tx.period / tx.n)) | 0) % tx.n + tx.n) % tx.n, fast = T.ph === 'out' || T.t < 0.3, ph = T.phase;
    if (K.draw) { try { K.draw(Sp, T, fr); cnt('discDraw'); return; } catch (e) { fail('draw', e); } }   // [m64c] row-owned flight sprites
    if (K.glow && !ph) Sp.push({ tex: 'glow_w', x: T.x, y: T.y, z: T.z - 0.35, w: 1.0, h: 0.7, add: K.glow.add !== false, alpha: K.glow.a + 0.25 * T.lvl, lit: false, shadow: false, tint: [K.glow.col[0], K.glow.col[1], K.glow.col[2], 1] });
    const tex = tx.blur && fast && (T.t * 30 | 0) % 2 ? tx.blur : tx.pre + fr;
    if (M.k.fx) S.ghosts.forEach((g, i) => { if (i === 0) return; const gf = (((g.f / (tx.period / tx.n)) | 0) % tx.n + tx.n) % tx.n; Sp.push({ tex: !BD.trail && tx.blur ? tx.blur : tx.pre + gf, x: g.x, y: g.y, z: g.z - 0.25, w: 0.5, h: 0.5, lit: false, glow: 0.4, shadow: false, alpha: (ph ? 0.25 : 0.45) / i }); });
    Sp.push({ tex, x: T.x, y: T.y, z: T.z - 0.25, w: 0.5, h: 0.5, lit: false, glow: 0.6, shadow: !ph, alpha: ph ? 0.5 : 1 });
    cnt('discDraw');
  }
  // thrown-only ribbon: drawn into the world buffer with the depth test, so walls hide it like any particle. Slightly transparent, per-shield colour.
  poll('trail', () => {
    if (typeof renderParticles !== 'function' || typeof ZB === 'undefined') return false; if (renderParticles._bd) return true;
    const _rp = renderParticles;
    renderParticles = function (cam) { const r = _rp.apply(this, arguments); try { if (BD.trail && M.k.fx && S.T && S.T.K && !S.T.K.noRibbon && S.trail.length > 1 && G.state === 'play') ribbon(cam, S.T.K.trail); } catch (e) { fail('trail', e); } return r; };
    cp(_rp, renderParticles); renderParticles._bd = 1; return true;
  });
  function ribbon(cam, tr) {
    const dx = Math.cos(cam.ang), dy = Math.sin(cam.ang), now = G.t, pts = S.trail, n = pts.length;
    for (let i = 1; i < n; i++) {
      const p0 = pts[i - 1], p1 = pts[i], L = Math.hypot(p1.x - p0.x, p1.y - p0.y, p1.z - p0.z), m = Math.max(1, Math.ceil(L / 0.04));
      for (let j = 0; j < m; j++) {
        const f = j / m, x = p0.x + (p1.x - p0.x) * f, y = p0.y + (p1.y - p0.y) * f, z = p0.z + (p1.z - p0.z) * f, age = (now - (p0.t + (p1.t - p0.t) * f)) / tr.life; if (age >= 1 || age < 0) continue;
        if (p0.ph && p1.ph) continue;
        const rx = x - cam.x, ry = y - cam.y, depth = rx * dx + ry * dy; if (depth < 0.35) continue;
        const sc = EP / depth, sx = EW / 2 + (-rx * dy + ry * dx) * sc, sy = EH / 2 + cam.pitch - (z - cam.eye) * sc;
        const k = 1 - age, w = Math.max(RK, Math.min(4 * RK, tr.w * sc * k)), a = tr.a * k, c0 = tr.col, c1 = tr.col2;
        const cr = c0[0] + (c1[0] - c0[0]) * age, cg = c0[1] + (c1[1] - c0[1]) * age, cb = c0[2] + (c1[2] - c0[2]) * age;
        const x0 = Math.max(0, Math.round(sx - w / 2)), x1 = Math.min(EW, Math.round(sx + w / 2)), y0 = Math.max(0, Math.round(sy - w / 2)), y1 = Math.min(EH, Math.round(sy + w / 2));
        for (let r = y0; r < Math.max(y1, y0 + 1) && r < EH; r++) for (let c = x0; c < Math.max(x1, x0 + 1) && c < EW; c++) {
          const idx = r * EW + c; if (ZB[idx] <= depth) continue; const q = PIX[idx]; let R0 = q & 255, G0 = (q >> 8) & 255, B0 = (q >> 16) & 255;
          if (tr.add) { R0 = Math.min(255, R0 + cr * a); G0 = Math.min(255, G0 + cg * a); B0 = Math.min(255, B0 + cb * a); }
          else { R0 += (cr - R0) * a; G0 += (cg - G0) * a; B0 += (cb - B0) * a; }
          PIX[idx] = 0xff000000 | ((B0 | 0) << 16) | ((G0 | 0) << 8) | (R0 | 0);
        }
      }
    }
    cnt('ribbon');
  }
  function tick(dt) {
    hintTick();
    if (RUN && RUN.on && RUN.stage >= 3 && !unlocked()) markUnlock();   // m63b: unlock BEFORE the has() gate (was unreachable)
    const K = curT();   // [bd]
    if (K) { tickBD(dt, K); return; }
    if (!has()) { if (P.m63out) { P.m63out = false; S.T = null; } S.chg = null; P.m63chg = 0; return; }
    stepThrow(dt);
    const canCharge = P.off === 'shield' && !P.m63out && P.shieldUp && P.raise > 0.5 && !G.finisher;
    if (canCharge && atkHeld()) { if (!S.chg) S.chg = { t: 0 }; S.chg.t += dt; }
    else if (S.chg) { const t = S.chg.t; S.chg = null; if (FNDF_ && t < B.chgFull) { fizz(t); } else if (t >= (window.M64H && M64H.k.tap ? M64H.tapMin : B.chg0 + 0.05) && !P.m63out && P.off === 'shield') doThrow(cl((t - B.chg0) / (B.chgFull - B.chg0), 0, 1)); }
    P.m63chg = S.chg ? cl((S.chg.t - B.chg0) / (B.chgFull - B.chg0), 0, 1) : 0;
    if (P.m63chg >= 1 && !S.readyPing) { S.readyPing = true; try { SFX.play('glint', 0.7); } catch (e) { } cnt('full'); } if (!S.chg) S.readyPing = false;
  }
  poll('update', () => {
    if (typeof update !== 'function') return false; if (update._m63) return true;
    const _u = update;
    update = function (dt) { const r = _u.apply(this, arguments); try { if (G.state === 'play') tick(dt); } catch (e) { fail('tick', e); } return r; };
    cp(_u, update); update._m63 = 1; return true;
  });
  M.give = (id) => { if (id && M.giveEpic) { if (M.giveEpic(id)) return 1; if (window.M64C && M64C.clear) M64C.clear(); } P.mods.m63sh = 1;   /* [m64c] give(id): a mythic id equips it; anything else (e.g. 'm63shield') clears the mythics -> Starbreaker */ P.m63out = false; if (P.off !== 'shield') { P.off = 'shield'; P.swapT = 0; } return 1; };

  // ---------------- parry / bash ----------------
  poll('hurt', () => {
    if (typeof hurtPlayer !== 'function') return false; if (hurtPlayer._m63) return true;
    const _h = hurtPlayer;
    hurtPlayer = function (dmg, sx, sy, opt) {
      let tw = false, t0 = 0;
      try { if (M.k.parry && has() && P.shieldUp && !(opt && opt.noparry) && P.shieldT >= 0.22 && P.shieldT < ((curT() || {}).parryW || B.parryW)) {   /* [m64c] row parryW */ tw = true; t0 = P.shieldT; P.shieldT = 0.2; } } catch (e) { }
      try { const Kb = has() && curT(); if (Kb && Kb.blk != null && opt && !opt.blockMul) { opt.blockMul = P.mods && P.mods.oath ? 0.05 : Math.max(0.01, 1 - Kb.blk); cnt('blkRow'); } } catch (e) { }   // [m64c] row block absorb (game.js default 0.15)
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
      try { if (o && o.src === 'bash' && has()) { dmg *= ((curT() || {}).bashMul || B.bashMul);   /* [m64c] row bashMul */ o.kb = Math.max(o.kb || 0, 5); if (e && e.alive) { const Kr = curT(); S.fx.push({ k: 'ring', x: e.x, y: e.y, z: e.z + e.h * 0.5, t: G.t, col: Kr && Kr.pingHex, col2: Kr && Kr.ringHex }); }   /* [m64c] col */ cnt('bash'); } } catch (er) { }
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
        if (T && artOK && T.K) drawDiscBD(Sp, T);   // [bd]
        else if (T && artOK) {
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
          ctx.globalCompositeOperation = f.col ? 'source-over' : 'lighter';   // [m64c] row-coloured pings use normal blend
          if (f.k === 'ping') { // metallic ping: 4-point star + ring
            const L = (f.big ? 16 : 10) * sc * (1 - k * 0.5); ctx.globalAlpha = 1 - k; ctx.fillStyle = f.col || '#ffffff';
            ctx.fillRect(Math.round(pr.x - L), Math.round(pr.y), Math.round(L * 2), Math.max(1, Math.round(2 * sc * (1 - k)))); ctx.fillRect(Math.round(pr.x), Math.round(pr.y - L * 0.8), Math.max(1, Math.round(2 * sc * (1 - k))), Math.round(L * 1.6));
            if (!f.noring) { ctx.strokeStyle = css(GOLD, 1); ctx.lineWidth = Math.max(1, Math.round(2 * (1 - k))); ctx.beginPath(); ctx.ellipse(pr.x, pr.y, 4 + 18 * k * sc, (4 + 18 * k * sc) * 0.6, 0, 0, 6.283); ctx.stroke(); }   // [bd] new code never draws the ring
          } else { // bash impact rings
            for (let j = 0; j < 3; j++) { const kk = k * 1.3 - j * 0.15; if (kk <= 0 || kk >= 1) continue; ctx.globalAlpha = (1 - kk) * 0.9; ctx.strokeStyle = f.col ? (j === 1 ? f.col : f.col2 || f.col) : j === 1 ? '#ffffff' : css(GOLD, 1); ctx.lineWidth = Math.max(1, Math.round(3 * (1 - kk)));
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
      try { if ((has() || curT()) && P.off === 'shield' && G.state === 'play') post(ctx); } catch (e) { fail('vm', e); }   // [bd] wooden too
      return r;
    };
    cp(_dv, drawViewModel); drawViewModel._m63 = 1; return true;
  });
  // charge glow + catch flash drawn in the held disc's own frame (hooked on WFX.shield, which gets the exact viewmodel transform)
  poll('wfx', () => {
    if (!window.WFX || typeof WFX.shield !== 'function') return false; if (WFX.shield._m63) return true;
    const _w = WFX.shield;
    WFX.shield = function (ctx, sx, sy, rot, sc, ex) { const r = _w.apply(this, arguments); try { if ((has() || curT()) && !P.m63out) local(ctx, sx, sy, rot, sc, ex); } catch (e) { fail('wfx', e); } /* [bd] wooden too */ return r; };
    cp(_w, WFX.shield); WFX.shield._m63 = 1; return true;
  });
  function local(ctx, sx, sy, rot, sc, ex) {
    const t = G.t, c = P.m63chg || 0, ca = t - S.catchT, cx = 80, cy = 95, Kc = curT(), GOLD = Kc ? Kc.chg[0] : GOLD0, CRIM = Kc ? Kc.chg[1] : CRIM0, cb = Kc ? S.catchBig : 1;   // [bd] per-shield charge colours, clean-catch flash 1.2x
    if (!(S.chg && S.chg.t > 0.12) && !(ca >= 0 && ca < 0.25) && !(window.M64E && M64E.k.a && Kc && Kc.heldGlow && window.M64C && M64C.heldRim && M64C.heldRim()) && !FNDHAURA_) return;   // fndH: keep going for the idle aura   /* [m64e] AD 6c: epics draw their held rim at rest / raised (?m64ea=0 off) */
    if (Kc && Kc.local) { try { Kc.local(ctx, sx, sy, rot, sc, ex, c, ca); } catch (e) { fail('local', e); } return; }   // [m64c] row-owned charge ring / catch burst
    ctx.save(); ctx.translate(Math.round(sx), Math.round(sy)); ctx.rotate(rot); ctx.scale(sc * ex, sc); ctx.globalCompositeOperation = 'lighter';
    { const chgOn = !!(S.chg && S.chg.t > 0.12), kG = chgOn && FNDHGLOW_ ? (fndHA.aura ? FNDHIDLE_ + (1 - FNDHIDLE_) * c : Math.max(c, 0.15)) : (fndHA.aura ? FNDHIDLE_ : 0);
    if (kG > 0) { const pul = chgOn ? 0.6 + 0.4 * Math.sin(t * (10 + 16 * c)) : 0.85 + 0.15 * Math.sin(t * 2.2); ctx.globalAlpha = 1; const g = ctx.createRadialGradient(cx, cy, 30, cx, cy, 104); g.addColorStop(0, css(GOLD, 0.05 * kG)); g.addColorStop(0.72, css(GOLD, 0.45 * kG * pul)); g.addColorStop(0.86, css(CRIM, 0.35 * kG)); g.addColorStop(1, css(CRIM, 0));
    ctx.fillStyle = g; ctx.fillRect(cx - 108, cy - 112, 216, 224); if (!chgOn) cnt('fndHaura'); } }   // fndH: idle aura = the charge glow at low alpha; charging brightens from it
    if (S.chg && S.chg.t > 0.12) {
      const k = Math.max(c, 0.15), pul = 0.6 + 0.4 * Math.sin(t * (10 + 16 * c));
      if (FNDHRING_) { ctx.strokeStyle = css(c >= 1 && !O('1') ? [255, 255, 255] : GOLD, 0.6 + 0.4 * k); ctx.lineWidth = c >= 1 ? 4 : 3; ctx.beginPath(); ctx.ellipse(cx, cy, 80, 94, 0, -Math.PI / 2, -Math.PI / 2 + 6.283 * Math.max(0.05, c)); ctx.stroke(); }   // fndH: the filling charge ring on the held shield is off (the fndF meter bar replaces it); the colour glow above stays
      if (M.k.fx) for (let i = 0; i < 14; i++) { const a = i * 0.449 + t * 2.4, d = (1 - ((t * 1.8 + i * 0.071) % 1)) * 50 + 82; ctx.globalAlpha = 0.6 + 0.4 * k; ctx.fillStyle = i & 1 ? '#ffe08a' : '#ff6070'; ctx.fillRect(Math.round(cx + Math.cos(a) * d) - 1, Math.round(cy + Math.sin(a) * d * 1.15) - 1, 3, 3); }
      if (c >= 1) { ctx.globalAlpha = 0.10 + 0.08 * Math.sin(t * 30); ctx.fillStyle = O('1') ? '#ffd060' : '#ffffff'; ctx.beginPath(); ctx.ellipse(cx, cy, 76, 90, 0, 0, 6.283); ctx.fill(); }
      cnt('chgDraw');
    }
    if (ca >= 0 && ca < 0.25 && O('1')) {   // m63o1: 8 pixel-snapped 3x3 gold ticks + a thin gold ring (no white disc, no soft ellipse)
      const k = ca / 0.25, lw = Math.max(1, Math.round(2 / sc));
      ctx.globalCompositeOperation = 'source-over';
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.3927, d = (84 + 46 * k) * cb; ctx.globalAlpha = 0.6 * (1 - k); ctx.fillStyle = i & 1 ? '#fff6d0' : '#ffe08a'; ctx.fillRect(Math.round(cx + Math.cos(a) * d) - 1, Math.round(cy + Math.sin(a) * d * 1.15) - 1, 3, 3); }
      ctx.globalAlpha = 0.85 * (1 - k); ctx.strokeStyle = css(GOLD, 1); ctx.lineWidth = lw; ctx.beginPath(); ctx.ellipse(cx, cy, Math.round((80 + 14 * k) * cb), Math.round((94 + 16 * k) * cb), 0, 0, 6.283); ctx.stroke(); cnt('catchDraw');   // m64a: clean-catch 1.2x applies to the gold-ticks flash too
    } else if (ca >= 0 && ca < 0.25) { const k = ca / 0.25; ctx.globalAlpha = 1 - k; ctx.fillStyle = '#fff6d0';
      for (let i = 0; i < 12; i++) { const a = i * 0.5236; ctx.save(); ctx.translate(cx, cy); ctx.rotate(a); ctx.fillRect(78 * cb, -2, (20 + 60 * k) * cb, 4); ctx.restore(); }
      ctx.strokeStyle = css(GOLD, 1); ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(cx, cy, (80 + 40 * k) * cb, (94 + 46 * k) * cb, 0, 0, 6.283); ctx.stroke();
      if (!Kc) { ctx.globalAlpha = 0.5 * (1 - k); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(cx, cy, 76, 90, 0, 0, 6.283); ctx.fill(); } cnt('catchDraw'); }   // [bd] no white disc on the new path
    ctx.restore();
  }
  function post(ctx) {
    if (M.k.hint && P.shieldUp && !P.m63out && !S.chg && S.hintN < 400 && typeof text === 'function' && (!window.M64I || !M64I.hintA || M64I.hintA() > 0)) { S.hintN++; ctx.save(); ctx.globalAlpha = 0.85 * (window.M64I && M64I.hintA ? M64I.hintA() : 1);   /* [m64i] PT#3: first 1.5 s of a raise only, gone after 3 throws (?m64ihint=0) */ const msg = FNDF_ ? (PADON() ? 'HOLD R2 UNTIL FULL' : 'HOLD UNTIL FULL: THROW') : (PADON() ? 'HOLD R2: THROW' : 'HOLD ATTACK: THROW'); const hx = window.__m63m ? 252 : W / 2, ha = window.__m63m ? 'left' : 'center'; text(ctx, msg, hx, H * 0.62, '#ffd060', ha); ctx.restore(); }   // m63m: sit to the right of the raised disc so 'ATTACK' is not covered; ?m63m=0 restores centered
  }
  M.st = () => ({ on: M.on, k: M.k, n: M.n, err: M.err, has: has(), out: !!P.m63out, unl: unlocked(), art: artOK, bd: BD, cur: (curT() || {}).id || null });
})();
