// ===== exp01: EXPANSION 01 "The Long Road Down", first slice (stages 1 + 2) + exp02 slice 2 (stages 3, 4, 5) =====
//   ?exp02=0 -> stages 3-5 exactly as before (no stamp); ?exp02s3=0 / ?exp02s4=0 / ?exp02s5=0 -> one stage off
// Spec: /workspace/newgame/design/expansion-01/ (README, stages, story, first-slice, replayability). Owner sign-off t548.
// Adds optional puzzle / breather / vault rooms AROUND the fights. Combat is locked: no enemy, boss, weapon, whip,
// stageCfg or boon numbers change. Every fight room keeps its spawns. Existing secrets and hidden walls untouched.
//   ?exp01=0       -> everything off: stages are byte-identical to before (no stamp, no hooks run)
//   ?exp01puz=0    -> no rooms / puzzles / keys / vaults / latch (story + shrine-less)
//   ?exp01rpg=0    -> no Ansel, shrines, pacts, candles (rooms still stamp, without the RPG props)
//   ?exp01story=0  -> old story text everywhere
// Stage 1 (hand-built nave): placed by hand. Stage 2 (procedural catacombs): prefabs stamped into free 9x9 grid slots
// after generation with their own RNG fnv(seed+':exp01:2') -> Daily / seeds keep their fight layout.
// Whip latch swing is back for the jump puzzles only (owner t548: "Bring the whip swing back for puzzles"); the old
// stage-1 clerestory censer stays removed (m35).
(function () {
  'use strict';
  const Q = location.search, z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const S30F = k => !/[?&]fndS30=0(&|$)/.test(location.search) && !new RegExp('[?&]fndS30' + k + '=0(&|$)').test(location.search);
  const S30PUZ = S30F('puz'), S30GATE = S30F('gate'), S30CH = S30F('chase'), S30GD = 2.2;   // fndS30: late puzzles / stage-7 run gate / mythic first finds (?fndS30=0 = fndS27a)
  const off = z('exp01');
  const M = window.EXP01 = { on: !off, k: { puz: !off && !z('exp01puz'), rpg: !off && !z('exp01rpg'), story: !off && !z('exp01story') }, n: {}, err: [], v: 'exp04a' };
  for (const k of [3, 4, 5]) M.k['s' + k] = !off && !z('exp02') && !z('exp02s' + k);
  for (const k of [6, 7, 8]) M.k['s' + k] = !off && !z('exp03') && !z('exp03s' + k);   // exp03: stages 6-8 (?exp03=0 all off, ?exp03s6|s7|s8=0 one off)
  for (const k of [9, 10]) M.k['s' + k] = !off && !z('exp04') && !z('exp04s' + k);   // exp04: stages 9-10 (?exp04=0 all off, ?exp04s9|s10=0 one off)
  const FND = !z('fndA');   // fndA (findability slice): ?fndA=0 = dbg01 build exactly. Sub-flags: fndAplace (more placement fallbacks), fndAmark (doorway glow + sigil), fndAmap (minimap marks), fndAtoast (side-passage toast), fndAbanner (pinned room tip, no TIP / NEW: banners inside rooms)
  const FE = !z('fndE');   // fndE (slice E): ?fndE=0 = fndD build exactly. Sub-flags here: fndEban (fixed banner slot) fndEtoast (side-passage toast early) fndEmap (bigger minimap diamonds) fndExr (?exproom re-applies after a rebuild) fndElabel (hide the floating duplicate label while the banner is up)
  const FKK = { xr: !z('fndK') && !z('fndKxr') };   // fndK: ?fndK=0 / ?fndKxr=0 = fndJ build. xr: ?exproom stands you at the wanted room's own entry, not at its corridor-mouth door (on packed stage-10 layouts that door can sit inside another room's box, so you spawned in the key room and read its hint)
  window.FNDK = Object.assign(window.FNDK || {}, { on: !z('fndK'), xr: FKK.xr, v: 'fndKa' });
  const FEK = { ban: FE && !z('fndEban'), toast: FE && !z('fndEtoast'), map: FE && !z('fndEmap'), xr: FE && !z('fndExr'), lbl: FE && !z('fndElabel'), esc: FE && !z('fndEesc') };
  let feBanAt = 0; const feBan = {};
  const FK = { place: FND && !z('fndAplace'), mark: FND && !z('fndAmark'), map: FND && !z('fndAmap'), toast: FND && !z('fndAtoast'), banner: FND && !z('fndAbanner') };
  M.fnd = FK; M.v = 'fndAa';
  const DBG01 = !z('dbg01');   // dbg01: text/tip-timing/test-spawn fixes (?dbg01=0 = exp04 exactly)
  const fail = (w, e) => { if (M.err.length < 30) M.err.push(w + ': ' + (e && (e.stack || e.message) || e)); };
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; };
  if (off) return;
  const copy = (a, b) => { for (const x of Object.keys(a)) b[x] = a[x]; return b; };
  const DBG = () => typeof DEBUGRUN !== 'undefined' && !!window.DEBUGRUN;

  // ---------------------------------------------------------------- RNG
  const fnv = s => { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; };
  const mul = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

  // ---------------------------------------------------------------- story (story.md, current version)
  const STORY = {
    intro: [['The Lich King stole the sun and stuffed it in a box.', 'Night has been going on rather a long time.'],
      ['He keeps the box at the bottom of his castle.', 'Ten dead lieutenants mind the stairs.'],
      ['This is Baron Dragomir. He has already died three times.', 'He gets up anyway. They call him THE UNYIELDING.']],
    ending: [['The crown hits the floor and rolls under a pew.', 'The Lich King is slightly less king now.'],
      ['Dragomir opens the box. The sun comes out, squinting.', 'Morning, after a fashion.'],
      ['Under the throne, something is still breathing.', 'Dragomir sighs, and starts looking for a shovel.']],
    m13alt: [['Under the throne a knight kneels. He has your face.', 'He is the Dragomir who stayed kneeling.'],
      ['You can burn a banner twice, it turns out.', 'This one screams on the way down.'],
      ['A new flag goes up. No crown. Just a sun.', 'THE UNYIELDING has nothing left to kneel to.']],
    toast: { 1: 'He took the sun. You are here to pinch it back.', 2: 'Kill the Brood Mother before her children eat you.', 3: 'Bring down the Ossuary Colossus. It is mostly people.',
      4: 'Hunt the Alpha under the blood moon. Silver burns it.', 5: 'Find the Gargoyle Matriarch before she finds you.', 6: 'Survive the champions. Then kill the Minotaur.',
      7: 'Stop Morwen before she stands the whole graveyard up.', 8: 'Jump the lava. Then kill Cerberax, all three heads.', 9: 'Beat Sir Valcor. He has been on duty four centuries.',
      10: 'The Lich King has the box. Take it off him.' },
    lore: { 1: 'Dragomir knelt here once. The pews still smell of blood.', 2: 'The walls weep. Something in the dark is hungry.', 3: 'Every bone in this hall was somebody, once.',
      4: 'The hedges are moving. That is not the wind.', 5: 'The bells have not rung in a century. Mind the statues.', 6: 'The crowd is only bones. They still want a show.',
      7: 'Green fire over the graves. Nobody here stays buried.', 8: 'The forges never cooled. Neither did the hounds.', 9: 'Rain through the broken glass. The throne is close.',
      10: 'The Reliquary hums. He already knows your name.', abyss: 'It keeps going down. So, unfortunately, do you.' },
    lines: { vknight: ['"Another pilgrim. Kneel, and I will make it quick."', '"The blood was never mine to keep, was it?"'], spider: ['"Little fly. My children are so hungry."', '"Eat... him... my... no, wait..."'],
      colossus: ['"I am built from ten thousand who tried before you."', '"Put me back in the ground. Please."'], alphawolf: ['"The moon is ours, Baron. Run."', '"The pack will remember your scent."'],
      matriarch: ['"Stone does not bleed. Stone does not forgive."', '"The belfry falls silent at last."'], minotaur: ['"The crowd wants your head. I aim to please."', '"No cheering? Rude."'],
      witch: ['"Your bones will make a fine servant, Dragomir."', '"He promised I would never die..."'], cerberax: ['"Three heads. Three deaths. Choose."', '"The kennel gate is open. Good luck."'],
      uknight: ['"I swore an oath. I have kept it four hundred years."', '"Go on, then. Do what I could not."'], lich: ['"Kneel, Baron. Even the sun knelt, eventually."', '"Put that back. I was using the dark."'] },
    remap: { 'The vault ahead reeks of old blood.': 'Something large is practicing behind this door.', '"You burned the banner, Dragomir. I am what you left behind."': '"Look close, Dragomir. I have your face."' },
    gate: { lich: 'There he is. On the throne. Looking pleased.', blackbaron: 'A knight in black kneels here. He has your face.' },
  };
  // expansion lines (story.md "Signs and toasts", "Ansel", quips). Everything <= 56 chars.
  const T = {
    respite: ['RESPITE', "Nobody's trying to kill you. Enjoy it."],
    shrine: ['A shrine. Pick something.', 'I would pick wrong.'],
    key: ['IRON KEY', "Opens one door on this floor. That's the lot."],
    vault: ['THE VAULT OPENS', "You got it open. I'd have rattled at it for a week."],
    locked: ['Locked. Iron key, by the look of it.', 'Somewhere on this floor. Up high, probably.'],
    ansel1: ["Ansel. Local ghost. Candle's nearly out, sorry.", "I lost three candles. Don't look at me like that."],
    errand: ["ANSEL'S ERRAND", 'Find his three candles. One a floor, roughly.'],
    ansel2: ['Ansel again. Still dead. Still no candles.', 'One more candle on the next floor. Probably.'],
    quip1: ['Nice church. Shame about all the blood in the font.', "If you die, I'll... well, I'll still be here."],
    quip2: ["I wouldn't lick the walls. They're weeping for a reason.", "Spider's upstairs. I checked. Then I ran. I'm a ghost."],
    candle: n => ["ANSEL'S CANDLE  " + n + ' / 3', n >= 3 ? 'That is all of them. He will cry. Ghost tears.' : 'Cold wax, still smells of him. Keep it.'],
    leap: ['A dry chapel past the blood. RUN and JUMP.', 'Or whip the censer and swing across.'],
    loft: ['The organ loft. The stairs are mostly pews.', 'Climb. Mind the missing boards.'],
    plate: ['A loose stone under the green window.', 'Stand on it. Something down the hall clanks.'],
    gateopen: ['THE VESTRY GATE OPENS', 'It shuts again in 6 seconds. Run.'],
    gateshut: ['The vestry gate slams shut.', 'Try the loose stone again. Faster.'],
    skull: ['A skull in the wall is weeping green.', 'Whip it. It has clearly had a bad day.'],
    skullopen: ['The skull wall slides away.', 'Something small and waxy behind it.'],
    lids: ['Tomb lids over a pit. They sink when you land.', 'Keep moving. Whip the censer for the last gap.'],
    tomb: ['A climb up the old tombs.', 'The dead here were buried high. Rude of them.'],
    fall: ['The pit spits you back out.', 'Tomb lids do not wait. Neither should you.'],
    pactend: ['THE PACT ENDS', 'The boss gets the plain version of you.'],
  };

  // ---------------------------------------------------------------- run state (saved: RUN.exp, via the m18sv hook)
  function ex() {
    if (!RUN.exp || RUN.exp.seed !== RUN.seed) RUN.exp = { v: 1, seed: RUN.seed, keys: {}, tokens: {}, shrine: {}, vault: {}, act: 1, choice: {}, mercy: false, met: {}, pact: null, rest: 0, used: {} };
    return RUN.exp;
  }
  M.ex = ex;
  const SV = () => { try { if (!SAVE.exp || typeof SAVE.exp !== 'object') SAVE.exp = { acts: 0, vaults: {}, lore: {}, rows: {} }; return SAVE.exp; } catch (e) { return { acts: 0, vaults: {}, lore: {}, rows: {} }; } };
  const row = (st, k) => { try { const s = SV(); const r = s.rows['s' + st] = s.rows['s' + st] || {}; if (!r[k]) { r[k] = 1; if (typeof writeSave === 'function') writeSave(); } } catch (e) { fail('row', e); } };
  const ach = id => { try { if (window.ACH && ACH.unlock && !DBG()) ACH.unlock(id); cnt('ach_' + id); } catch (e) { } };
  const stageOf = () => RUN.stage | 0;
  const abyssOn = () => { try { return typeof abyssDepth === 'function' && abyssDepth() > 0; } catch (e) { return false; } };
  const inFloor = () => !!(window.M20 && M20.FL && M20.FL.cur);
  const L = () => (typeof LEVEL !== 'undefined' && LEVEL.exp01 && LEVEL.exp01.MW === MW && LEVEL.exp01.st === stageOf() && !inFloor()) ? LEVEL.exp01 : null;

  // ---------------------------------------------------------------- art: recolors / variants of existing pixels only
  function mkTexFrom(name, src, fn) {   // copy an existing image, run a per-pixel recolor, register as tex + img
    try {
      if (Engine.tex[name] && Engine.imgs[name]) return true;
      const im = Engine.imgs[src]; if (!im || !(im.width > 1)) return false;
      const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
      const d = x.getImageData(0, 0, c.width, c.height), p = d.data;
      for (let i = 0; i < p.length; i += 4) if (p[i + 3]) { const o = fn(p[i], p[i + 1], p[i + 2]); p[i] = o[0]; p[i + 1] = o[1]; p[i + 2] = o[2]; }
      x.putImageData(d, 0, 0); Engine.imgs[name] = c; Engine.tex[name] = { w: c.width, h: c.height, d: new Uint32Array(x.getImageData(0, 0, c.width, c.height).data.buffer) }; return true;
    } catch (e) { fail('tex ' + name, e); return false; }
  }
  function curseIcon(name, src) {   // m64c (AD signoff-quick #2): curse recolor + 1px #0E0F14 outline + #E8DCC0 bone highlight, so the icon separates from the violet card
    try {
      if (Engine.tex[name] && Engine.imgs[name]) return true;
      const im = Engine.imgs[src]; if (!im || !(im.width > 1)) return false;
      const sc = Math.max(1, Math.floor(20 / Math.max(im.width, im.height))), W = Math.max(22, im.width * sc + 2), H = Math.max(22, im.height * sc + 2), c = document.createElement('canvas'); c.width = W; c.height = H;
      const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(im, Math.floor((W - im.width * sc) / 2), Math.floor((H - im.height * sc) / 2), im.width * sc, im.height * sc);
      const d = x.getImageData(0, 0, W, H), p = d.data, a0 = new Uint8Array(W * H); let lmax = 0;
      for (let i = 0; i < W * H; i++) if (p[i * 4 + 3] > 40) { a0[i] = 1; lmax = Math.max(lmax, lum(p[i * 4], p[i * 4 + 1], p[i * 4 + 2])); }
      for (let i = 0; i < W * H; i++) { const q = i * 4; if (a0[i]) { const l = lum(p[q], p[q + 1], p[q + 2]), o = l >= lmax * 0.88 ? [232, 220, 192] : curse(p[q], p[q + 1], p[q + 2]); p[q] = o[0]; p[q + 1] = o[1]; p[q + 2] = o[2]; p[q + 3] = 255; }
        else { const X0 = i % W, Y0 = (i / W) | 0; let nb = false; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = X0 + dx, yy = Y0 + dy; if (xx >= 0 && yy >= 0 && xx < W && yy < H && a0[yy * W + xx]) nb = true; }
          if (nb) { p[q] = 14; p[q + 1] = 15; p[q + 2] = 20; p[q + 3] = 255; } else p[q + 3] = 0; } }
      x.putImageData(d, 0, 0); Engine.imgs[name] = c; Engine.tex[name] = { w: W, h: H, d: new Uint32Array(x.getImageData(0, 0, W, H).data.buffer) }; cnt('curseIcon'); return true;
    } catch (e) { fail('icon ' + name, e); return false; }
  }
  function mkTex(name, w, h, draw) {
    if (Engine.tex[name]) return; const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x);
    Engine.imgs[name] = c; const dd = x.getImageData(0, 0, w, h); Engine.tex[name] = { w, h, d: new Uint32Array(dd.data.buffer) };
  }
  const lum = (r, g, b) => 0.3 * r + 0.59 * g + 0.11 * b;
  // cold iron: desaturate the gold reliquary key, cool + darken it
  const iron = (r, g, b) => { const l = lum(r, g, b); return [Math.min(255, l * 0.78 + 14), Math.min(255, l * 0.82 + 18), Math.min(255, l * 0.92 + 26)]; };
  // cursed: push the existing icon toward the game's violet/bone curse palette (the Black Chapel purple)
  const curse = (r, g, b) => { const l = lum(r, g, b); return [Math.min(255, l * 0.85 + r * 0.25), Math.min(255, l * 0.55 + g * 0.1), Math.min(255, l * 1.0 + b * 0.25 + 18)]; };
  const AF = !/[?&](m64c|m64cart)=0(&|$)/.test(Q);   // m64c: AD exp01 quick art fixes (vault door, cursed icons); ?m64cart=0 = m64a art
  function vaultDoorTex() {
    if (Engine.tex.ex_vaultdoor) return Engine.tex.ex_vaultdoor;
    const w = 64, h = 64, d = new Uint32Array(w * h), C = (r, g, b) => 0xff000000 | (b << 16) | (g << 8) | r;
    if (AF) {   // m64c (AD signoff-quick #1): blackened-iron ramp, 16px planks with 1px seams, 2x2 rivets, lit strap tops, gold keyhole plate, 2-level ordered dither (no XOR moire)
      const X = h2 => [parseInt(h2.slice(1, 3), 16), parseInt(h2.slice(3, 5), 16), parseInt(h2.slice(5, 7), 16)], P0 = X('#2A2430'), P1 = X('#4A4258'), SE = X('#18161C'), ST = X('#3A3346'), SL = X('#5A5070'), RV = X('#8A8494');
      const BY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], put = (x, y, c) => { d[y * w + x] = C(c[0], c[1], c[2]); };
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const rx = x % 16, v = 0.62 - rx / 16 * 0.7 - y / 64 * 0.12, th = BY[(y & 3) * 4 + (x & 3)] / 16;
        let c = v > th ? P1 : P0; if (rx === 0) c = SE; if ((y >= 12 && y <= 14) || (y >= 50 && y <= 52)) c = (y === 12 || y === 50) ? SL : ST; if (x < 2 || y < 2 || x > 61 || y > 61) c = SE; put(x, y, c); }
      for (let ry = 2; ry < 62; ry += 16) for (let rx = 2; rx < 62; rx += 16) { put(rx, ry, RV); put(rx + 1, ry, P1); put(rx, ry + 1, P1); put(rx + 1, ry + 1, SE); }
      for (let y = 24; y <= 42; y++) for (let x = 25; x <= 38; x++) { const edge = x === 25 || x === 38 || y === 24 || y === 42; d[y * w + x] = y === 24 ? C(200, 160, 80) : edge ? C(160, 136, 80) : (y === 25 ? C(200, 160, 80) : C(120, 100, 60)); }
      for (let y = 29; y <= 38; y++) for (let x = 30; x <= 33; x++) { const hole = (y <= 32 && Math.hypot(x - 31.5, y - 31) < 2.2) || (y > 32 && x >= 31 && x <= 32); if (hole) d[y * w + x] = C(8, 4, 10); }
      return (Engine.tex.ex_vaultdoor = { w, h, d, _nm: 'ex_vaultdoor' });
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const n = ((x * 13 + y * 7) ^ (x * y)) & 7; let r = 28 + n, g = 22 + (n >> 1), b = 26 + n;
      const rx = x % 16, ry = y % 16; if (rx === 2 && ry === 2) { r = 70; g = 66; b = 72; }
      if (x < 2 || y < 2 || x > 61 || y > 61) { r = 18; g = 16; b = 20; }
      if ((y >= 12 && y <= 14) || (y >= 50 && y <= 52)) { r = 46; g = 40; b = 48; }                  // straps
      d[y * w + x] = C(r, g, b);
    }
    for (let y = 24; y <= 42; y++) for (let x = 25; x <= 38; x++) { const edge = x === 25 || x === 38 || y === 24 || y === 42; d[y * w + x] = edge ? C(106, 90, 58) : (y === 25 ? C(160, 136, 80) : C(120, 100, 60)); }
    for (let y = 29; y <= 38; y++) for (let x = 30; x <= 33; x++) { const hole = (y <= 32 && x >= 30 && x <= 33 && Math.hypot(x - 31.5, y - 31) < 2.2) || (y > 32 && x >= 31 && x <= 32); if (hole) d[y * w + x] = C(8, 4, 10); }
    return (Engine.tex.ex_vaultdoor = { w, h, d, _nm: 'ex_vaultdoor' });
  }
  function vaultWT() { try { if (typeof WALLDEFS === 'undefined') return null; let k = WALLDEFS.findIndex(q => q && q._ex); if (k < 0) { WALLDEFS.push({ base: vaultDoorTex(), tall: null, _ex: 1 }); k = WALLDEFS.length - 1; } return k; } catch (e) { fail('vaultWT', e); return null; } }
  let artOk = false;
  function ensureArt() {
    if (artOk) return true;
    let ok = mkTexFrom('p_exkey', 'p_key', iron);
    if (!AF) for (const [n, s] of [['ic_exglass', 'p_vial'], ['ic_exchalice', 'p_chalice'], ['ic_excrown', 'ic_gravecoin'], ['ic_exspurs', 'p_mana'], ['ic_exwake', 'ic_ironoath']]) ok = mkTexFrom(n, s, curse) && ok;
    // Ansel's candle: same parchment/wax palette + flame colours as the m9 lore page and the candelabra flames
    mkTex('p_excandle', 10, 18, x => { const R = (c, a, b, w, h) => { x.fillStyle = c; x.fillRect(a, b, w, h); };
      R('#5a3a20', 2, 15, 6, 3); R('#806048', 3, 15, 4, 1); R('#c8b088', 3, 6, 4, 9); R('#e8d8b0', 3, 6, 2, 9); R('#fff0d0', 3, 6, 1, 7); R('#a08868', 6, 7, 1, 8);
      R('#e8d8b0', 2, 9, 1, 2); R('#3a2010', 4, 4, 1, 2); R('#ff8030', 4, 1, 2, 3); R('#ffd060', 4, 2, 1, 2); R('#fff4c0', 4, 3, 1, 1); });
    if (AF) for (const [n, s] of [['ic_exglass', 'p_vial'], ['ic_exchalice', 'p_chalice'], ['ic_excrown', 'ic_gravecoin'], ['ic_exspurs', 'p_mana'], ['ic_exwake', 'p_excandle']]) ok = curseIcon(n, s) && ok;   // m64c: WAKE-CANDLE = Ansel's candle
    if (!Engine.tex.m20_oath) mkTex('m20_oath', 24, 40, x => {   // identical pixels to m20b's Oath Shrine (only built here if m20b has not built it yet)
      x.fillStyle = '#2a2430'; x.fillRect(5, 30, 14, 10); x.fillStyle = '#4a4258'; x.fillRect(5, 30, 14, 2); x.fillStyle = '#3a3346'; x.fillRect(8, 16, 8, 14); x.fillStyle = '#5a5070'; x.fillRect(8, 16, 2, 14);
      x.fillStyle = '#6a5a3a'; x.fillRect(3, 12, 18, 4); x.fillStyle = '#a08850'; x.fillRect(3, 12, 18, 1); x.fillStyle = '#c03040'; x.fillRect(11, 20, 2, 6); x.fillRect(9, 22, 6, 2); });
    // exp04: stained-glass window (lead frame, pointed arch, panes of one colour) and the hanging soul chain
    if (!Engine.tex.ex_glass0) {   // exp04: stained-glass window per colour (stone arch, dark lead, panes of one colour with light/dark facets)
      const PAL = [['#5a1020', '#a8243a', '#e0485a', '#ff8a90'], ['#14265e', '#2448a8', '#3f74e0', '#8fb4ff'], ['#5e4410', '#a87c1c', '#e0b030', '#ffe08a']];
      PAL.forEach((pal, ci) => mkTex('ex_glass' + ci, 14, 24, x => { const R = (c, a, b, w, h) => { x.fillStyle = c; x.fillRect(a, b, w, h); };
        R('#3a3444', 1, 6, 12, 18); R('#3a3444', 3, 3, 8, 3); R('#3a3444', 5, 1, 4, 2); R('#5a5268', 1, 6, 1, 18); R('#5a5268', 5, 1, 4, 1);
        R('#0c0a10', 2, 7, 10, 16); R('#0c0a10', 4, 4, 6, 3); R('#0c0a10', 6, 2, 2, 2);
        const panes = [[3, 5, 3, 2], [8, 5, 3, 2], [3, 8, 3, 4], [8, 8, 3, 4], [3, 13, 3, 4], [8, 13, 3, 4], [3, 18, 3, 4], [8, 18, 3, 4]];
        panes.forEach(([a, b, w, h], k) => { R(pal[(k * 3 + ci) % 3 + 1], a, b, w, h); R(pal[3], a, b, 1, 1); R(pal[0], a + w - 1, b + h - 1, 1, 1); });
        R(pal[2], 6, 3, 2, 2); }));
    }
    if (!Engine.tex.ex_plaque) mkTex('ex_plaque', 40, 18, x => { const R = (c, a, b, w, h) => { x.fillStyle = c; x.fillRect(a, b, w, h); };   // exp04: stone plaque with a gold rim and three round sockets for the colour pips
      R('#1a1420', 0, 0, 40, 18); R('#6a6078', 1, 1, 38, 16); R('#3a3446', 2, 2, 36, 14); R('#4a4258', 2, 2, 36, 1);
      for (const cx of [8, 20, 32]) { R('#14101a', cx - 5, 3, 10, 12); R('#241e2c', cx - 4, 4, 8, 10); }
      R('#a08850', 1, 1, 38, 1); R('#a08850', 1, 16, 38, 1); });
    if (!Engine.tex.ex_plq012) {   // exp04: wall plaque with the three colour pips painted INTO the texture (one canvas per colour order), so no separate pip sprites can be hidden behind it
      const PC = [['#7a0a14', '#e81e30', '#ff5560', '#ffc0c4'], ['#0a1e70', '#2456e6', '#5586ff', '#c0d8ff'], ['#7a5608', '#d8a010', '#ffd02e', '#fff4b0']];
      [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]].forEach(pm => mkTex('ex_plq' + pm.join(''), 40, 18, x => { const R = (c, a, b, w, h) => { x.fillStyle = c; x.fillRect(a, b, w, h); };
        R('#1a1420', 0, 0, 40, 18); R('#8a7ea0', 1, 1, 38, 16); R('#4a4258', 2, 2, 36, 14); R('#5e5470', 2, 2, 36, 1);
        R('#c8aa5a', 0, 0, 40, 1); R('#c8aa5a', 0, 17, 40, 1); R('#c8aa5a', 0, 0, 1, 18); R('#c8aa5a', 39, 0, 1, 18);
        pm.forEach((c, k) => { const cx = [8, 20, 32][k], cy = 9, col = PC[c];
          const disc = (r, cc) => { x.fillStyle = cc; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); };
          R('#100c16', cx - 5, 3, 10, 12);
          disc(4.8, '#07050a'); disc(4.0, col[0]); disc(3.3, col[1]); disc(2.3, col[2]);
          R(col[3], cx - 2, cy - 3, 2, 1); R(col[3], cx - 3, cy - 2, 1, 1); }); }));
    }
    if (!Engine.tex.ex_chain) mkTex('ex_chain', 10, 44, x => { for (let k = 0; k < 8; k++) { const y = k * 5 + 1, odd = k % 2;   // exp04: thicker, brighter soul chain (alternating links)
        if (odd) { x.fillStyle = '#0c0c12'; x.fillRect(3, y, 4, 5); x.fillStyle = '#d8e0ee'; x.fillRect(4, y + 1, 2, 3); x.fillStyle = '#7a8296'; x.fillRect(4, y + 3, 2, 1); }
        else { x.fillStyle = '#0c0c12'; x.fillRect(1, y, 8, 5); x.fillStyle = '#e6ecf8'; x.fillRect(2, y + 1, 6, 3); x.fillStyle = '#8a92a8'; x.fillRect(2, y + 3, 6, 1); x.fillStyle = '#0c0c12'; x.fillRect(4, y + 2, 2, 1); } }
      x.fillStyle = '#7dffb0'; x.fillRect(4, 41, 2, 3); });
    artOk = ok; return ok;
  }

  // ---------------------------------------------------------------- pickups
  PICK.exkey = { tex: 'p_exkey', h: 0.4, gc: [190, 205, 235], f(p) { const E = ex(); E.keys[stageOf()] = 1; toast(T.key[0], T.key[1], '#c8d4ec', 3.4); try { SFX.play('glint'); SFX.play('secret', 0.5); } catch (e) { } row(stageOf(), 'key'); cnt('key'); return true; } };
  PICK.excandle = { tex: 'p_excandle', h: 0.4, gc: [255, 200, 110], f(p) {
    const E = ex(); E.tokens[stageOf()] = 1; const n = Object.keys(E.tokens).length; const t = T.candle(n); toast(t[0], t[1], '#ffd890', 3.6);
    try { SFX.play('glint'); SFX.play('secret', 0.4); } catch (e) { } row(stageOf(), 'candle'); cnt('candle'); return true; } };
  PICK.exvault = { tex: 'p_reliq', h: 0.55, gc: [190, 90, 255], f(p) { setTimeout(() => { try { if (G.state === 'play') vaultPick(); } catch (e) { fail('vaultpick', e); } }, 250); return true; } };
  if (!PICK.shards) PICK.shards = { tex: 'p_shard', h: 0.34, gc: [200, 110, 255], f(p) { if (typeof shardGain === 'function') shardGain(p.amt || 10, null); return true; } };

  // ---------------------------------------------------------------- the Cursed Reliquary (5 relics, vault-only until first found)
  const CURSED = [
    { id: 'exglass', name: 'GLASS ROSARY', icon: 'ic_exglass', desc: '+25% damage with every weapon. You take +20% damage.', take() { P.mods.exglass = 1; } },
    { id: 'exchalice', name: 'HUNGRY CHALICE', icon: 'ic_exchalice', desc: '+40 max health. Pickups heal 30% less.', take() { P.mods.exchalice = 1; P.maxhp += 40; P.hp += 40; } },
    { id: 'excrown', name: "PAUPER'S CROWN", icon: 'ic_excrown', desc: '+75% Reliquary Shards this run. -15 max health.', take() { P.mods.excrown = 1; P.maxhp = Math.max(30, P.maxhp - 15); P.hp = Math.min(P.hp, P.maxhp); } },
    { id: 'exspurs', name: 'ASHEN SPURS', icon: 'ic_exspurs', desc: '+15% move speed, rolls recover 20% faster. -20 max health.', take() { P.mods.exspurs = 1; P.mods.spd += 0.15; P.maxhp = Math.max(30, P.maxhp - 20); P.hp = Math.min(P.hp, P.maxhp); } },
    { id: 'exwake', name: 'WAKE-CANDLE', icon: 'ic_exwake', desc: 'Parry window +30%. Kills no longer drop blood vials.', take() { P.mods.exwake = 1; } },
  ];
  for (const c of CURSED) { c.kind = 'RELIC'; c.r = 'rare'; c.cursed = true; c.ok = () => !(P.mods && P.mods[c.id]); if (!UPG.find(u => u.id === c.id)) UPG.push(c); try { LOCKED.add(c.id); } catch (e) { fail('locked', e); } }
  M.CURSED = CURSED;
  let pickMode = null;   // 'shrine' | 'vault' while our pick screen is up
  function openPick(mode, cards) {
    ensureArt(); pickMode = mode; RUN.mini = true; RUN.m36keep = false; RUN.choices = cards; RUN.sel = 0; RUN.pickT = 0; RUN.picked = null;
    G.state = 'pick'; try { releaseAll && releaseAll(); } catch (e) { } if (document.exitPointerLock) document.exitPointerLock(); try { SFX.play('secret'); } catch (e) { }
  }
  function vaultPick() {
    const E = ex(), st = stageOf(); const have = CURSED.filter(c => c.ok());
    const R = mul(fnv((RUN.seed | 0) + ':exvault:' + st)); const pool = have.slice(), out = [];
    while (out.length < 2 && pool.length) out.push(pool.splice((R() * pool.length) | 0, 1)[0]);
    if (S30CH && (st === 5 || st === 8)) try {   // fndS30 chase: the mythic shield's first find (stage 5 vault = Thornwheel, stage 8 = Vesper Rose); the stage-reach unlock stays as the fallback
      const mid = st === 5 ? 'm64thorn' : 'm64rose', M6 = window.M64C, it = M6 && M6.items && M6.items.find(q => q.id === mid), sv = SAVE.fnd30 = (SAVE.fnd30 && typeof SAVE.fnd30 === 'object') ? SAVE.fnd30 : {}; sv.mf = sv.mf || {};
      const ownM = !!(P.mods && (P.mods.m64thorn || P.mods.m64rose || P.mods.m64crown));
      if (it && !sv.mf[mid] && !ownM && M6.unlocked && M6.unlocked(mid) && !window.DEBUGRUN) { sv.mf[mid] = 1; if (out.length >= 2) out[1] = it; else out.push(it); toast('A MYTHIC SHIELD LIES HERE', it.name, '#ff6070', 3.4); try { writeSave(); } catch (e) { } cnt('s30myth'); }
    } catch (e) { fail('s30myth', e); }
    if (!out.length) { const v = shardGain(25, null); toast('THE RELIQUARY IS BARE', '+' + v + ' shards for your trouble.', '#d090ff', 3); return; }   // never the heal-to-full fallback
    openPick('vault', out); cnt('vaultPick');
  }
  // the 'choose' hook: shrine cards are not boons (keep them out of RUN.picks); a cursed relic joins the normal pool for good
  if (typeof choose === 'function') {
    const _ch = choose;
    choose = function (i) {
      const u = RUN.choices && RUN.choices[i]; const was = RUN.picked; const r = _ch.apply(this, arguments);
      try {
        if (!was && RUN.picked && u) {
          if (u.exShrine) { const k = RUN.picks.lastIndexOf(u.id); if (k >= 0) RUN.picks.splice(k, 1); }
          if (u.cursed) { try { if (!SAVE.unl[u.id]) { SAVE.unl[u.id] = 1; if (typeof writeSave === 'function') writeSave(); toast('THE CURSED RELIQUARY', u.name + ' can now turn up in any run.', '#c890ff', 3.4); } } catch (e) { } }
        }
      } catch (e) { fail('choose', e); }
      return r;
    }; copy(_ch, choose);
  }
  // titles on our pick screens: same card screen, our words
  if (typeof drawPick === 'function' && typeof text === 'function') {
    const _dp = drawPick;
    drawPick = function (ctx) {
      if (!pickMode || G.state !== 'pick' || !RUN.mini) { pickMode = G.state === 'pick' && RUN.mini ? pickMode : null; return _dp.apply(this, arguments); }
      const MAP = pickMode === 'shrine' ? { 'ELITE SPOILS': 'WAYSIDE SHRINE', 'CLAIM ONE RELIC': 'PICK ONE, OR WALK AWAY', RELIC: 'SHRINE', COMMON: 'NOTHING', RARE: 'A PRICE', 'A/D or ARROWS choose   ENTER / CLICK / 1-3 take': 'A/D choose   ENTER take   ESC walk away' } : { 'ELITE SPOILS': 'THE VAULT', 'CLAIM ONE RELIC': 'CLAIM ONE CURSED RELIC', RELIC: 'CURSED RELIC', RARE: 'CURSED' };
      const _t = text; text = function (c, s) { if (typeof s === 'string' && MAP[s]) arguments[1] = MAP[s]; return _t.apply(this, arguments); };
      try { return _dp.apply(this, arguments); } finally { text = _t; }
    }; copy(_dp, drawPick);
  }

  if (typeof pickInput === 'function') {
    const _pi = pickInput;
    pickInput = function (rdt) {
      try {
        if (pickMode === 'shrine' && G.state === 'pick' && RUN.mini && !RUN.picked && RUN.pickT >= 0.6 && (KP.Escape || KP.Backspace || KP.PadBack)) {
          RUN.mini = false; RUN.choices = null; G.state = 'play'; pickMode = null; try { releaseAll && releaseAll(); } catch (e) { } try { SFX.play('swing', 0.25); } catch (e) { } cnt('leave');
          for (const k of ['Escape', 'Backspace', 'PadBack']) KP[k] = false; return;
        }
      } catch (e) { fail('leave', e); }
      return _pi.apply(this, arguments);
    }; copy(_pi, pickInput);
  }
  // ---------------------------------------------------------------- combat-adjacent effects (pacts + cursed relics only; base numbers untouched)
  const pact = () => { const E = RUN.exp; return (RUN.on && E && E.pact && E.pact.st === stageOf()) ? E.pact.k : null; };
  // the castle boss gate keys off P.y alone (row 10 opens it, y<8.2 seals it). The loft and the crypt vault sit on/above
  // that row, so hold the gate still while the player stands in an Expansion cell.
  if (typeof updateDoors === 'function') {
    const _ud = updateDoors;
    updateDoors = function (dt) {
      let g = null, s0 = null;
      try { const S = L(); const D = LEVEL.doors; if (S && (S.st === 1 || S.st >= 3) && D && D.gate && (D.gate.state === 'closed' || D.gate.state === 'open') && S.cells.has(cellAt(P.x, P.y))) { g = D.gate; s0 = g.state; g.state = 'ex_hold'; } } catch (e) { }
      try { return _ud.apply(this, arguments); } finally { if (g && g.state === 'ex_hold') g.state = s0; }
    }; copy(_ud, updateDoors);
  }
  // our latch points hang high over pits: with the engine's pitch clamp (+-150) a censer straight overhead falls out of the
  // 0.93 aim cone. For Expansion hooks only, looking up (pitch >= 60) and facing it within the same cone (yaw) is enough.
  if (typeof hookInAim === 'function') {
    const _ha = hookInAim;
    hookInAim = function () {
      const r = _ha.apply(this, arguments); if (r) return r;
      try {
        if (!L() || P.pitch < 60) return r; const ez = P.z + 0.62; let best = null, bd = 1e9;
        for (const h of LEVEL.hooks) {
          if (!h || !h.ex || h.used) continue; const dx = h.x - P.x, dy = h.y - P.y, dz = h.z - ez, hd = Math.hypot(dx, dy), d = Math.hypot(hd, dz);
          if (d > h.range || P.z < h.minZ || dz < 0.4 || hd < 0.05) continue;
          if ((dx * Math.cos(P.ang) + dy * Math.sin(P.ang)) / hd < 0.93) continue;
          if (Math.atan2(dz, hd) < Math.atan(P.pitch / PROJ) - 0.2) continue;   // must actually be above where you look... roughly
          if (!losCells(P.x, P.y, h.x, h.y)) continue;
          if (d < bd) { bd = d; best = h; }
        }
        if (best) cnt('aimAssist'); return best || r;
      } catch (e) { return r; }
    }; copy(_ha, hookInAim);
  }
  if (typeof damageEnemy === 'function') {
    const _de = damageEnemy;
    damageEnemy = function (e, dmg, o) {
      try { if (RUN.on && typeof dmg === 'number') { let k = 1; if (pact() === 'blood') k *= 1.12; if (P.mods && P.mods.exglass) k *= 1.25; if (k !== 1) { dmg *= k; cnt('dmgK'); cnt('dmgK_' + ((o && o.src) || 'melee')); } } } catch (er) { }
      return _de.call(this, e, dmg, o);
    }; copy(_de, damageEnemy);
  }
  if (typeof rogueEnemyDmg === 'function') {
    const _rd = rogueEnemyDmg;
    rogueEnemyDmg = function (dmg, opt) {
      let d = _rd.apply(this, arguments);
      try { if (RUN.on && !(opt && opt.env)) { let k = 1; if (pact() === 'curse') k *= 1.25; if (P.mods && P.mods.exglass) k *= 1.2; if (k !== 1) d = Math.round(d * k); } } catch (e) { }
      return d;
    }; copy(_rd, rogueEnemyDmg);
  }
  if (typeof hurtPlayer === 'function') {   // Wake-Candle: parry window +30% (shield raise time scaled for this one check)
    const _hp = hurtPlayer;
    hurtPlayer = function (dmg, sx, sy, opt) {
      let sc = 0;
      try { if (RUN.on && P.mods && P.mods.exwake && P.shieldUp && P.shieldT > 0) { sc = P.shieldT; P.shieldT = P.shieldT / 1.3; } } catch (e) { }
      try { return _hp.apply(this, arguments); } finally { if (sc && P.shieldUp) P.shieldT = sc; }
    }; copy(_hp, hurtPlayer);
  }
  if (typeof shardGain === 'function') { const _sg = shardGain; shardGain = function (n, e) { try { if (RUN.on && P.mods && P.mods.excrown && n > 0) n = n * 1.75; } catch (er) { } return _sg.call(this, n, e); }; copy(_sg, shardGain); }
  let killing = 0;
  if (typeof killEnemy === 'function') { const _ke = killEnemy; killEnemy = function () { killing++; try { return _ke.apply(this, arguments); } finally { killing--; } }; copy(_ke, killEnemy); }
  if (typeof mkPickup === 'function') { const _mp = mkPickup; mkPickup = function (type) { const p = _mp.apply(this, arguments); try { if (killing && type === 'vial' && RUN.on && P.mods && P.mods.exwake) { p.taken = true; cnt('wakeVial'); } } catch (e) { } return p; }; copy(_mp, mkPickup); }
  for (const k of Object.keys(PICK)) { const D = PICK[k]; if (!D || typeof D.f !== 'function' || D._ex) continue; const f0 = D.f; D.f = function (p) { const h0 = P.hp; const r = f0.apply(this, arguments); try { if (r && RUN.on && P.mods && P.mods.exchalice && P.hp > h0) { P.hp -= Math.round((P.hp - h0) * 0.3); cnt('chalice'); } } catch (e) { } return r; }; D._ex = 1; }

  // ---------------------------------------------------------------- the shrine
  function shrineCards() {
    const st = stageOf(), cost = 10 + 2 * st, gain = 20 + 3 * st, out = [];
    if (P.hp <= P.maxhp * 0.6 && (RUN.shardsRun || 0) >= cost) out.push({ id: 'exs_rest', exShrine: 1, kind: 'RELIC', r: 'rare', name: 'REST', icon: 'p_vial', desc: '+25 health. Costs ' + cost + ' shards from this run.',
      ok: () => true, take() { RUN.shardsRun = Math.max(0, (RUN.shardsRun || 0) - cost); P.hp = Math.min(P.maxhp, P.hp + 25); const E = ex(); E.shrine[st] = 'rest'; E.rest++; cnt('rest'); } });
    if (P.hp > 20) out.push({ id: 'exs_blood', exShrine: 1, kind: 'RELIC', r: 'rare', name: 'BLOOD PACT', icon: 'ic_berserk', desc: 'Lose 15 health now. +12% damage with every weapon until the boss gate.',
      ok: () => true, take() { P.hp = Math.max(20, P.hp - 15); const E = ex(); E.shrine[st] = 'blood'; E.pact = { k: 'blood', st }; G.flashR = 0.3; cnt('blood'); } });
    out.push({ id: 'exs_curse', exShrine: 1, kind: 'RELIC', r: 'rare', name: 'CURSE PACT', icon: 'ic_gravecoin', desc: '+' + gain + ' shards now. Foes hit 25% harder until the boss gate.',
      ok: () => true, take() { RUN.shardsRun = (RUN.shardsRun || 0) + gain; RUN.shardFlash = 0.6; const E = ex(); E.shrine[st] = 'curse'; E.pact = { k: 'curse', st }; cnt('curse'); } });
    // walking away: ESC / Backspace / pad Circle closes the shrine (pickInput wrapper below)
    return out;
  }

  // ---------------------------------------------------------------- map helpers
  const I = (x, y) => y * MW + x;
  const inb = (x, y) => x >= 1 && y >= 1 && x < MW - 1 && y < MH - 1;
  function cellSet(S, x, y, fh, ch, ft, ct, wt) {   // carve one open cell (remember the old one so a failed room can be undone)
    const i = I(x, y); if (!S.undo.has(i)) S.undo.set(i, [SOLID[i], FH[i], CH[i], FT[i], CT[i], WT[i], SKY[i]]);
    SOLID[i] = 0; FH[i] = fh; CH[i] = ch; FT[i] = ft; CT[i] = ct || 0; WT[i] = wt || 0; SKY[i] = 0; S.cells.add(i);
  }
  function wallSet(S, x, y, wt, solid) { const i = I(x, y); if (!S.undo.has(i)) S.undo.set(i, [SOLID[i], FH[i], CH[i], FT[i], CT[i], WT[i], SKY[i]]); if (solid !== false) { SOLID[i] = 1; FH[i] = 99; } WT[i] = wt; }
  function undo(S) { for (const [i, v] of S.undo) { SOLID[i] = v[0]; FH[i] = v[1]; CH[i] = v[2]; FT[i] = v[3]; CT[i] = v[4]; WT[i] = v[5]; SKY[i] = v[6]; } S.undo.clear(); S.cells.clear(); }
  // Expansion lights are cheap "fills": no LOS rays and no entry in LEVEL.lights, stamped only on our own cells (so nothing
  // bleeds into the original map). They are re-stamped after any later buildLightmap of the same level; nothing here ever
  // triggers a rebuild (TU Performance: each LEVEL.lights entry costs 10-13 ms per build and the map is rebuilt 5-7x).
  function stampFills(S) {
    const LW = MW * LR, LH = MH * LR;
    for (const Lt of S.fills) {
      const R = Lt.r; const x0 = Math.max(0, Math.floor((Lt.x - R) * LR)), x1 = Math.min(LW - 1, Math.ceil((Lt.x + R) * LR)), y0 = Math.max(0, Math.floor((Lt.y - R) * LR)), y1 = Math.min(LH - 1, Math.ceil((Lt.y + R) * LR));
      for (let ly = y0; ly <= y1; ly++) for (let lx = x0; lx <= x1; lx++) {
        const wx = (lx + 0.5) / LR, wy = (ly + 0.5) / LR, d = Math.hypot(wx - Lt.x, wy - Lt.y); if (d > R) continue;
        const ci = cellAt(wx, wy); if (ci < 0 || !S.fmask.has(ci)) continue;
        let k = 1 - d / R; k = k * k * Lt.i; const j = ly * LW + lx;
        if (Lt.flicker) { LTr[j] += Lt.c[0] * k; LTg[j] += Lt.c[1] * k; LTb[j] += Lt.c[2] * k; } else { LMr[j] += Lt.c[0] * k; LMg[j] += Lt.c[1] * k; LMb[j] += Lt.c[2] * k; }
      }
    }
  }
  function addLights(list, S) {
    try { S.fills = list.slice(); S.lmRef = LEVEL.lights; S.fmask = new Set(); for (const i of S.cells) { const x = i % MW, y = (i / MW) | 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < MW && yy < MH && (dx === 0 && dy === 0 || SOLID[yy * MW + xx])) S.fmask.add(yy * MW + xx); } } stampFills(S); M.n.fills = list.length; } catch (e) { fail('lights', e); }
  }
  if (typeof buildLightmap === 'function') {
    const _bl = buildLightmap;
    buildLightmap = function (lights) {
      const r = _bl.apply(this, arguments);
      try { const S = LEVEL.exp01; if (S && S.fills && S.lmRef && lights === S.lmRef && LEVEL.lights === S.lmRef) { stampFills(S); cnt('refill'); } } catch (e) { fail('refill', e); }
      return r;
    }; copy(_bl, buildLightmap);
  }

  // ---------------------------------------------------------------- the state of one built stage (lives on LEVEL so side floors stash it)
  function newS(st) {
    return { st, MW, MH, undo: new Map(), cells: new Set(), zones: [], hooks: [], plates: [], gates: [], lids: [], spr: [], tips: [], keyAt: null, vault: null, shrine: null, ansel: null, lorePos: null, loreDone: false, pits: [], rooms: [], built: [], doorOK: new Set() };
  }

  // ================================================================ STAGE 1: THE RUINED NAVE (hand placed)
  function buildNave(S) {
    const E = ex(), st = 1, puz = M.k.puz, rpg = M.k.rpg;
    // strip the old stage-1 clerestory censer (m35 removed it; we keep it removed while our own hooks use the latch)
    LEVEL.hooks = (LEVEL.hooks || []).filter(h => !(h && h.id === 'censer' && !h.ex));
    LEVEL.signs = (LEVEL.signs || []).filter(s => !(s && /censer hangs/i.test(s.text || '')));
    const Lt = [], GLD = [1.0, 0.8, 0.25], WARM = [1.0, 0.6, 0.28], RED = [1.0, 0.15, 0.2];
    if (puz) {
      // --- P: Transept Leap -> Ansel's first candle. A ledge off the south lip, a 2-tile blood gap, a 3x3 side chapel.
      for (const [x, y] of [[26, 13], [27, 12], [27, 13]]) cellSet(S, x, y, 0, 3.8, 0, 0);
      for (const [x, y] of [[28, 12], [29, 12], [28, 13], [29, 13]]) { cellSet(S, x, y, -2.2, 3.8, 6, 0); S.pits.push(I(x, y)); }
      for (let y = 11; y <= 13; y++) for (let x = 30; x <= 32; x++) cellSet(S, x, y, 0, 3.0, 4, 1);
      cellSet(S, 32, 12, 0.36, 3.0, 5, 1, 13);   // the little altar
      S.rooms.push({ id: 'leap', box: [30, 11, 33, 14], kind: 'puzzle', entry: [27.5, 12.9] });
      Lt.push({ x: 31.5, y: 12.2, r: 3.4, i: 0.95, c: GLD }, { x: 28.95, y: 12.5, r: 3.0, i: 1.25, c: RED }, { x: 28.95, y: 12.55, r: 2.2, i: 0.8, c: GLD, flicker: true }, { x: 26.6, y: 13.2, r: 2.2, i: 0.45, c: WARM });
      S.spr.push({ k: 'candelabra', x: 30.45, y: 11.35 });
      if (!(E.tokens[st]) && rpg) LEVEL.pickups.push({ type: 'excandle', x: 32.5, y: 12.5 });
      S.hooks.push({ id: 'censer', ex: 1, x: 28.95, y: 12.55, z: 2.35, range: 6.0, minZ: -9, lands: [{ x: 27.5, y: 12.95, z: 0 }, { x: 30.65, y: 12.5, z: 0 }], land: { x: 30.65, y: 12.5, z: 0 } });
      S.tips.push({ x: 26.5, y: 13.6, r: 1.35, t: T.leap });
      S.zones.push({ box: [26, 12, 33, 14], pit: true, entry: [26.6, 13.5], back: [27.5, 12.95] });

      // --- P: Organ Loft -> the Iron Key. Through the west organ (8,10): pew 0.42, pulpit 0.84, saint 1.26, a missing board, the key.
      cellSet(S, 8, 10, 0, 3.0, 3, 1);
      for (let y = 8; y <= 12; y++) for (let x = 5; x <= 7; x++) cellSet(S, x, y, 0, 3.4, 3, 1);
      for (const [x, y] of [[3, 10], [4, 10]]) cellSet(S, x, y, 0, 3.4, 3, 1);
      cellSet(S, 6, 12, 0.42, 3.4, 3, 1, 12); cellSet(S, 5, 12, 0.84, 3.4, 3, 1, 12);
      for (const [x, y] of [[4, 12], [3, 12], [3, 11], [4, 11], [3, 8], [4, 8], [3, 9], [4, 9]]) cellSet(S, x, y, 1.26, 3.4, 2, 1, 0);
      for (let y = 7; y <= 13; y++) wallSet(S, 2, y, 5); for (let x = 3; x <= 7; x++) wallSet(S, x, 7, 5);
      S.rooms.push({ id: 'loft', box: [3, 8, 8, 13], kind: 'puzzle', entry: [7.4, 10.5] });
      Lt.push({ x: 4.0, y: 8.9, r: 3.0, i: 0.9, c: GLD }, { x: 6.6, y: 11.0, r: 3.2, i: 0.6, c: WARM, flicker: true }, { x: 8.5, y: 10.5, r: 2.0, i: 0.4, c: GLD });
      S.spr.push({ k: 'candelabra', x: 7.5, y: 8.4 });
      if (!E.keys[st] && !E.vault[st]) { LEVEL.pickups.push({ type: 'exkey', x: 3.55, y: 8.55 }); S.keyAt = [3.55, 8.55, 1.26]; }
      S.tips.push({ x: 9.4, y: 10.5, r: 1.3, t: T.loft });

      // --- V: The Crypt Door. An iron door at the east end of the north lip; a small vault behind it.
      { const vw = vaultWT(); wallSet(S, 26, 10, vw == null ? 11 : vw); }
      cellSet(S, 27, 10, 0, 3.0, 7, 0);
      for (let y = 6; y <= 9; y++) for (let x = 27; x <= 31; x++) cellSet(S, x, y, 0, 3.0, 5, 0);
      for (let y = 5; y <= 10; y++) { const i = I(32, y); if (SOLID[i]) wallSet(S, 32, y, 8); }
      S.vault = { x: 26, y: 10, open: !!E.vault[st], ch: 3.0, ft: 7, wt: WT[I(26, 10)], told: false, contents: [{ type: 'shards', x: 29.5, y: 7.4, amt: 13 }], lore: [30.6, 6.7] };
      S.rooms.push({ id: 'vault', box: [27, 6, 32, 11], kind: 'vault', entry: [27.5, 10.5] });
      Lt.push({ x: 29.5, y: 7.5, r: 3.6, i: 0.9, c: [0.75, 0.45, 1.0] }, { x: 27.5, y: 10.3, r: 1.8, i: 0.5, c: GLD });
      S.spr.push({ k: 'candelabra', x: 31.5, y: 6.45 });
      S.lorePos = [30.6, 6.7];
    }
    // --- B: the Vestry (Ansel + Wayside Shrine) behind a gate in the east chapel, opened by a plate in the nave aisle.
    if (puz || rpg) {
      wallSet(S, 29, 30, 10);
      for (let y = 31; y <= 33; y++) for (let x = 29; x <= 36; x++) cellSet(S, x, y, 0, 3.0, 1, 1);
      S.gates.push({ id: 'vestry', x: 29, y: 30, ch: 3.0, state: 'closed', t: 0, dur: 6.0, ft: 1, wt: 10, inside: [29, 31, 37, 34], latched: false });
      S.plates.push({ x: 25, y: 24, gate: 'vestry', down: false });
      cellSet(S, 25, 24, 0.04, 3.8, 5, 0, 13);
      S.tips.push({ x: 25.5, y: 24.5, r: 2.2, t: T.plate });
      S.zones.push({ box: [29, 31, 37, 34], breather: true, name: 'vestry' });
      Lt.push({ x: 32.5, y: 32.0, r: 4.2, i: 0.95, c: WARM, flicker: true }, { x: 32.5, y: 31.6, r: 2.0, i: 0.8, c: [1.0, 0.7, 0.4] }, { x: 35.3, y: 32.0, r: 2.6, i: 0.8, c: [0.6, 0.85, 1.0] }, { x: 25.5, y: 24.5, r: 1.6, i: 0.45, c: GLD });
      S.spr.push({ k: 'candelabra', x: 30.0, y: 31.4 }, { k: 'candelabra', x: 36.5, y: 33.6 });
      if (rpg) { S.shrine = { x: 32.5, y: 31.45, used: !!E.shrine[st], hold: 0, cool: 0 }; S.ansel = { x: 35.3, y: 31.9, lines: T.ansel1, quips: T.quip1, first: true }; }
    }
    if (FK.mark) { try { Lt.push(...doorLights(S)); } catch (e) { fail('doorLights', e); } }
    addLights(Lt, S);
  }

  // ================================================================ STAGE 2: THE WEEPING CATACOMBS (prefabs into free grid slots)
  const SS = 9, OX = 2, OY = 12;
  function slotFreeAt(sx, sy) { for (let y = sy - 1; y <= sy + SS; y++) for (let x = sx - 1; x <= sx + SS; x++) { if (x < 0 || y < 0 || x >= MW || y >= MH) return false; if (!SOLID[I(x, y)]) return false; } return true; }
  function slotFree(cx, cy) { return slotFreeAt(OX + cx * SS, OY + cy * SS); }
  function mainRegion() {   // what you can walk to from the start without breaking a wall
    const m = new Uint8Array(MW * MH); const q = [I(LEVEL.start.x | 0, LEVEL.start.y | 0)]; m[q[0]] = 1;
    while (q.length) { const i = q.pop(), x = i % MW, y = (i / MW) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const j = I(x + dx, y + dy); if (!inb(x + dx, y + dy) || m[j] || SOLID[j]) continue; m[j] = 1; q.push(j); } }
    return m;
  }
  // local 7x7 -> world, with the door side (local +y) facing dir d
  function xf(sx, sy, d) {
    const o = (u, v) => d[1] === 1 ? [u, v] : d[1] === -1 ? [6 - u, 6 - v] : d[0] === 1 ? [v, 6 - u] : [6 - v, u];
    const op = (u, v) => d[1] === 1 ? [u, v] : d[1] === -1 ? [7 - u, 7 - v] : d[0] === 1 ? [v, 7 - u] : [7 - v, u];
    return { c: (u, v) => { const [a, b] = o(u, v); return [sx + 1 + a, sy + 1 + b]; }, p: (u, v) => { const [a, b] = op(u, v); return [sx + 1 + a, sy + 1 + b]; } };
  }
  // find a straight 1-wide corridor from local door column dc to the main region (never touching anything else)
  function findDoor(cx, cy, main, avoid, maxLen) { return findDoorAt(OX + cx * SS, OY + cy * SS, main, avoid, maxLen); }
  function findDoorAt(sx, sy, main, avoid, maxLen) {
    maxLen = maxLen || 8;
    const out = [];
    for (const d of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
      const X = xf(sx, sy, d);
      for (const dc of [3, 2, 4, 5]) {
        const [x0, y0] = X.c(dc, 6); let x = x0 + d[0], y = y0 + d[1]; const cells = []; let ok = false, tgt = null;
        for (let k = 0; k <= maxLen; k++) {
          if (!inb(x, y)) break; const i = I(x, y);
          if (!SOLID[i]) { if (main[i] && Math.abs(FH[i]) < 0.05 && !avoid(x, y)) { ok = cells.length >= 1; tgt = [x, y]; } break; }
          // a corridor cell may only touch: the previous cell / the room (first), or the target (last)
          let bad = false;
          for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nx = x + ax, ny = y + ay; if (nx === x - d[0] && ny === y - d[1]) continue; if (nx === x + d[0] && ny === y + d[1]) continue;
            if (!SOLID[I(nx, ny)]) { bad = true; break; }
          }
          if (bad) break;
          cells.push([x, y]); x += d[0]; y += d[1];
        }
        if (ok && cells.length <= maxLen) {
          // the cell just before the target must not open sideways onto anything but main floor
          const [lx, ly] = cells[cells.length - 1]; let side = false;
          for (const [ax, ay] of [[d[1], d[0]], [-d[1], -d[0]]]) { const j = I(lx + ax, ly + ay); if (!SOLID[j] && !main[j]) side = true; }
          if (!side) out.push({ d, dc, cells, tgt });
        }
      }
    }
    return out;
  }
  // prefab bodies (local coords, door at the bottom, x 0..6, y 0..6). FT: crypt [crypt, crypt2, lid, blood, stone2, marble, altar]
  function stampShrine(S, X, P0) {   // B: Weeping Shrine + the Weeping Skull false wall (P-WHIP) -> Ansel's candle
    const E = ex(), st = 2, rpg = M.k.rpg; const Lt = [];
    for (let v = 1; v <= 6; v++) for (let u = 2; u <= 6; u++) { const [x, y] = X.c(u, v); cellSet(S, x, y, 0, 3.0, v <= 2 ? 5 : 1, 0); }
    const [nx, ny] = X.c(0, 3); cellSet(S, nx, ny, 0, 2.4, 6, 0);                   // the candle niche
    const [fx, fy] = X.c(1, 3); wallSet(S, fx, fy, 12);                             // false wall (crypt WT 12 = t_cryptfalse)
    for (const [u, v] of [[1, 1], [1, 2], [1, 4], [1, 5], [1, 6]]) { const [x, y] = X.c(u, v); wallSet(S, x, y, 2); }   // skull wall along that side
    const [hx, hy] = X.p(2.06, 3.5);
    if (M.k.puz) S.hooks.push({ id: 'exskull', ex: 1, x: hx, y: hy, z: 1.45, range: 4.8, minZ: -9, wall: [fx, fy], niche: [nx, ny] });
    const [cxp, cyp] = X.p(0.5, 3.5); if (rpg && !E.tokens[st]) S.niche = { type: 'excandle', x: cxp, y: cyp };
    const [sx2, sy2] = X.p(4.5, 1.45); if (rpg) S.shrine = { x: sx2, y: sy2, used: !!E.shrine[st], hold: 0, cool: 0 };
    { const [x, y] = X.p(6.5, 1.4); S.spr.push({ k: 'candelabra', x, y }); }
    const [lx, ly] = X.p(4.5, 2.5); Lt.push({ x: lx, y: ly, r: 4.4, i: 0.95, c: [1.0, 0.6, 0.28], flicker: true });
    const [gx, gy] = X.p(2.3, 3.5); Lt.push({ x: gx, y: gy, r: 2.2, i: 0.75, c: [0.3, 1.0, 0.45] });
    const [tx, ty] = X.p(4.5, 6.5); S.tips.push({ x: tx, y: ty, r: 1.6, t: T.skull, need: () => S.hooks.some(h => h.id === 'exskull' && !h.used) });
    for (let v = 1; v <= 6; v++) for (let u = 2; u <= 6; u++) { const [x, y] = X.c(u, v); S.doorOK.add(I(x, y)); }
    const b = boxOf(X, 0, 1, 6, 6); S.zones.push({ box: b, breather: true, name: 'shrine' }); S.rooms.push({ id: 'shrine', box: b, kind: 'breather', entry: X.p(4.5, 6.4) });
    return Lt;
  }
  function stampTomb(S, X, combo) {   // P: Tomb-Lid Stair -> Iron Key, plus the Ossuary niche breather (Ansel + the stage's lore page)
    // combo (only 2 free slots on this map): the shrine stands under the tomb ledge and the weeping skull wall is the west wall
    const E = ex(), st = 2, rpg = M.k.rpg; const Lt = [];
    for (let v = 0; v <= 6; v++) for (let u = 0; u <= 6; u++) { const [x, y] = X.c(u, v); cellSet(S, x, y, 0, 3.4, v >= 5 ? 1 : (combo && v >= 1 && v <= 2 && u >= 3 && u <= 5) ? 5 : 0, 0); }
    if (combo) {
      for (let v = 0; v <= 6; v++) { const [x, y] = X.c(0, v); if (v === 4) wallSet(S, x, y, 12); else wallSet(S, x, y, 2); }
      const [nx, ny] = X.c(-1, 4); cellSet(S, nx, ny, 0, 2.4, 6, 0);
      const [fx, fy] = X.c(0, 4); const [hx, hy] = X.p(1.06, 4.5);
      if (M.k.puz) S.hooks.push({ id: 'exskull', ex: 1, x: hx, y: hy, z: 1.45, range: 4.8, minZ: -9, wall: [fx, fy], niche: [nx, ny] });
      const [cxp, cyp] = X.p(-0.5, 4.5); if (rpg && !E.tokens[st]) S.niche = { type: 'excandle', x: cxp, y: cyp };
      const [gx, gy] = X.p(1.3, 4.5); Lt.push({ x: gx, y: gy, r: 2.2, i: 0.75, c: [0.3, 1.0, 0.45] });
      const [sx2, sy2] = X.p(4.2, 1.35); if (rpg) S.shrine = { x: sx2, y: sy2, used: !!E.shrine[st], hold: 0, cool: 0 };
      const [tx2, ty2] = X.p(3.5, 5.6); S.tips.push({ x: tx2, y: ty2, r: 1.8, t: T.skull, need: () => S.hooks.some(h => h.id === 'exskull' && !h.used) });
      if (M.k.puz && !S.vault) {   // a one-cell vault nook in the east wall (local col 7 is inside this slot's border; col 8 stays solid)
        const [gx, gy] = X.c(6, 5), [vx, vy] = X.c(7, 5); const vw = vaultWT();
        wallSet(S, gx, gy, vw == null ? 7 : vw); cellSet(S, vx, vy, 0, 2.4, 6, 0);
        const a1 = X.p(7.5, 5.3), a2 = X.p(7.5, 5.75);
        S.vault = { x: gx, y: gy, open: !!E.vault[st], ch: 2.4, ft: 6, wt: WT[I(gx, gy)], told: false, contents: [{ type: 'exvault', x: a1[0], y: a1[1] }, { type: 'shards', amt: 12, x: a2[0], y: a2[1] }] };
        const [lx2, ly2] = X.p(7.5, 5.5); Lt.push({ x: lx2, y: ly2, r: 2.0, i: 1.1, c: [0.75, 0.45, 1.0] });
        S.rooms.push({ id: 'nook', box: boxOf(X, 7, 5, 7, 5), kind: 'vault', entry: X.p(5.5, 5.5) });
      }
    }
    if (M.k.puz) {
      for (const [u, v, h] of [[6, 3, 0.42], [6, 2, 0.84], [6, 1, 1.26], [6, 0, 1.26], [4, 0, 1.26], [3, 0, 1.26]]) { const [x, y] = X.c(u, v); cellSet(S, x, y, h, 3.4, 2, 0, 8); }
      const [kx, ky] = X.p(3.55, 0.55); if (S.vault && !E.keys[st] && !E.vault[st]) { LEVEL.pickups.push({ type: 'exkey', x: kx, y: ky }); S.keyAt = [kx, ky, 1.26]; }
      const [tx, ty] = X.p(5.5, 4.2); S.tips.push({ x: tx, y: ty, r: 1.5, t: T.tomb });
      const [ax, ay] = X.p(4.6, 1.2); Lt.push({ x: ax, y: ay, r: 3.0, i: 0.8, c: [0.75, 0.85, 1.0] });
    }
    const [ax, ay] = X.p(combo ? 2.0 : 1.5, 1.6); if (rpg) S.ansel = { x: ax, y: ay, lines: T.ansel2, quips: T.quip2, first: false };
    const [lpx, lpy] = X.p(combo ? 1.6 : 0.6, combo ? 6.4 : 4.4); S.lorePos = [lpx, lpy];
    for (const [u, v] of (combo ? [[2.6, 0.45]] : [[0.45, 0.45]])) { const [x, y] = X.p(u, v); S.spr.push({ k: 'candelabra', x, y }); }
    const [wx, wy] = X.p(1.6, 2.4); Lt.push({ x: wx, y: wy, r: 4.4, i: 1.1, c: [1.0, 0.6, 0.28], flicker: true });
    const [bx, by] = X.p(1.5, 1.5); Lt.push({ x: bx, y: by, r: 2.4, i: 0.7, c: [0.6, 0.85, 1.0] });
    for (let v = 1; v <= 6; v++) for (let u = combo ? 1 : 0; u <= 5; u++) { const [x, y] = X.c(u, v); S.doorOK.add(I(x, y)); }
    const b = boxOf(X, 0, 0, 6, 6); S.zones.push({ box: b, breather: true, name: 'ossuary' }); S.rooms.push({ id: 'tomb', box: b, kind: 'breather', entry: X.p(3.5, 6.4) });
    return Lt;
  }
  function stampLids(S, X) {   // P: Sinking Lids (P-CRUMBLE) + a censer latch over the last gap -> the vault (V)
    const E = ex(), st = 2; const Lt = [];
    for (let v = 0; v <= 6; v++) for (let u = 0; u <= 6; u++) {
      const [x, y] = X.c(u, v);
      if (v === 6) cellSet(S, x, y, 0, 3.2, 1, 0);                                         // entry ledge
      else if (v === 0 && u >= 3) cellSet(S, x, y, 0, 3.2, 4, 0);                          // far landing
      else if (u <= 1 && v <= 1) cellSet(S, x, y, 0, 2.6, 6, 0);                           // the vault
      else if ((u === 2 && v <= 2) || (u <= 1 && v === 2)) { const vw = vaultWT(); wallSet(S, x, y, u === 2 && v === 0 ? (vw == null ? 7 : vw) : 8); }   // vault walls + gate
      else if (v === 4 && (u === 1 || u === 3 || u === 5)) { cellSet(S, x, y, 0, 3.2, 2, 0, 8); S.lids.push({ i: I(x, y), x, y, st: 'up', t: 0, h: 0 }); }
      else { cellSet(S, x, y, -1.2, 3.2, 3, 0); S.pits.push(I(x, y)); }
    }
    for (let u = 0; u <= 6; u++) { const [x, y] = X.c(u, 6); S.doorOK.add(I(x, y)); }
    const [gx, gy] = X.c(2, 0); S.vault = { x: gx, y: gy, open: !!E.vault[st], ch: 2.6, ft: 6, wt: 7, told: false, contents: [{ type: 'shards', amt: 12, at: X.p(1.5, 1.5) }, { type: 'exvault', at: X.p(0.6, 0.6) }] };
    for (const c of S.vault.contents) { c.x = c.at[0]; c.y = c.at[1]; }
    const [hx, hy] = X.p(5.5, 2.5); const l1 = X.p(5.5, 4.5), l2 = X.p(5.5, 0.55);
    S.hooks.push({ id: 'censer', ex: 1, x: hx, y: hy, z: 2.0, range: 2.95, minZ: -9, lands: [{ x: l1[0], y: l1[1], z: 0 }, { x: l2[0], y: l2[1], z: 0 }], land: { x: l2[0], y: l2[1], z: 0 } });
    const ent = X.p(3.5, 6.45); const [tx, ty] = X.p(3.5, 6.5); S.tips.push({ x: tx, y: ty, r: 1.4, t: T.lids });
    const b = boxOf(X, 0, 0, 6, 6); S.zones.push({ box: b, pit: true, entry: ent, back: ent }); S.rooms.push({ id: 'lids', box: b, kind: 'puzzle', entry: ent });
    const [vx, vy] = X.p(1, 1); Lt.push({ x: vx, y: vy, r: 3.0, i: 1.15, c: [0.75, 0.45, 1.0] });
    for (const [u, v] of [[1.5, 4.0], [4.5, 3.5], [3.0, 2.0]]) { const [x, y] = X.p(u, v); Lt.push({ x, y, r: 2.8, i: 0.85, c: [0.3, 1.0, 0.45] }); }
    for (const [u, v] of [[1.5, 4.5], [3.5, 4.5], [5.5, 4.5]]) { const [x, y] = X.p(u, v); Lt.push({ x, y, r: 1.3, i: 0.7, c: [1.0, 0.75, 0.45] }); }
    const [ex2, ey2] = X.p(3.5, 6.3); Lt.push({ x: ex2, y: ey2, r: 3.4, i: 1.15, c: [1.0, 0.55, 0.22], flicker: true });
    const [dx2, dy2] = X.p(4.8, 0.45); Lt.push({ x: dx2, y: dy2, r: 3.0, i: 1.05, c: [1.0, 0.55, 0.22], flicker: true });
    for (const [u, v] of [[0.4, 6.6], [6.6, 0.4]]) { const [x, y] = X.p(u, v); S.spr.push({ k: 'candelabra', x, y }); }
    S.lidEntry = ent;
    return Lt;
  }
  function boxOf(X, u0, v0, u1, v1) { const a = X.c(u0, v0), b = X.c(u1, v1); return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]) + 1, Math.max(a[1], b[1]) + 1]; }
  function buildCatacombs(S) {
    const R = mul(fnv((RUN.seed | 0) + ':exp01:2'));
    const path = (LEVEL.rooms || []).filter(r => r.kind === 'path');
    const st = LEVEL.start, gp = LEVEL.gatePath || [0, 0];
    const roomAt = (x, y) => (LEVEL.rooms || []).find(r => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1);
    const avoid = (x, y) => Math.hypot(x + 0.5 - st.x, y + 0.5 - st.y) < 5.5 || Math.hypot(x + 0.5 - gp[0], y + 0.5 - gp[1]) < 4.5 || (roomAt(x, y) && roomAt(x, y).style === 'start')
      || (S.cells.has(I(x, y)) && !S.doorOK.has(I(x, y)));
    const pidx = (x, y) => { let best = 0, bd = 1e9; path.forEach((r, k) => { const d = Math.hypot((r.x0 + r.x1) / 2 - x, (r.y0 + r.y1) / 2 - y); if (d < bd) { bd = d; best = k; } }); return best; };
    const n = path.length || 1;
    const usedSlots = new Set();
    // candidates are recomputed after each stamp, so a room can also open off one of OUR rooms (chained wing)
    function cands(maxLen) {
      const main = mainRegion(), out = [];
      for (let cy = 0; cy < 5; cy++) for (let cx = 0; cx < 5; cx++) {
        if (usedSlots.has(cx + ',' + cy) || !slotFree(cx, cy)) continue; const doors = findDoor(cx, cy, main, avoid, maxLen); if (!doors.length) continue;
        const door = doors[(R() * Math.min(doors.length, 3)) | 0]; const mine = S.cells.has(I(door.tgt[0], door.tgt[1]));
        const k = mine ? (S.built.find(b => b.cellsHas && b.cellsHas(I(door.tgt[0], door.tgt[1]))) || { k: pidx(door.tgt[0], door.tgt[1]) }).k : pidx(door.tgt[0], door.tgt[1]);
        const rm = roomAt(door.tgt[0], door.tgt[1]);
        out.push({ cx, cy, door, k, mine, elite: !!(rm && rm.kind === 'elite'), r: R() });
      }
      if (!out.length && !maxLen) return cands(13);   // nothing close: allow a longer secret passage
      return out;
    }
    const c0 = cands(); M.lastCands = c0.length;
    M.lastFree = []; for (let cy = 0; cy < 5; cy++) for (let cx = 0; cx < 5; cx++) if (slotFree(cx, cy)) M.lastFree.push([cx, cy]);
    const tries = M.k.puz ? [[['lids', 0.5], ['tomb', 0.85], ['shrine', 0.3]], [['tomb', 0.85], ['lids', 0.5], ['shrine', 0.3]], [['tomb', 0.85], ['shrine', 0.3], ['lids', 0.5]], [['lids', 0.45], ['combo', 0.8]], [['combo', 0.8], ['lids', 0.45]], [['combo', 0.7]]] : [[['tomb', 0.85], ['shrine', 0.3]], [['combo', 0.7]]];
    let Lt = [];
    for (const order of tries) {
      Lt = []; let okAll = true;
      for (const [kind, want] of order) {
        const cs = cands(); let c = null, bs = 1e9;
        for (const q of cs) { const sc = Math.abs(q.k / n - want) + (q.elite ? 0.15 : 0) + (q.mine ? 0.12 : 0) + q.r * 0.05; if (sc < bs) { bs = sc; c = q; } }
        if (!c) { okAll = false; break; }
        const sx = OX + c.cx * SS, sy = OY + c.cy * SS, X = xf(sx, sy, c.door.d); const before = new Set(S.cells), nr0 = S.rooms.length;
        try {
          const lt = kind === 'shrine' ? stampShrine(S, X) : kind === 'tomb' ? stampTomb(S, X) : kind === 'combo' ? stampTomb(S, X, true) : stampLids(S, X);
          for (const [x, y] of c.door.cells) cellSet(S, x, y, 0, 2.7, 1, 0);
          const mineCells = new Set([...S.cells].filter(i => !before.has(i)));
          for (let q = nr0; q < S.rooms.length; q++) S.rooms[q].bk = kind;
          S.built.push({ kind, slot: [c.cx, c.cy], door: c.door.tgt, dcells: c.door.cells, dd: c.door.d, k: c.k, chained: c.mine, cellsHas: i => mineCells.has(i) });
          usedSlots.add(c.cx + ',' + c.cy); Lt.push(...lt);
        } catch (e) { fail('stamp ' + kind, e); okAll = false; break; }
      }
      if (okAll) break;
      // roll back this attempt completely and try the smaller packing
      undo(S); usedSlots.clear(); LEVEL.pickups = LEVEL.pickups.filter(p => !(p.type === 'exkey' || p.type === 'excandle'));
      const fresh = newS(2); for (const k of Object.keys(fresh)) S[k] = fresh[k]; cnt('repack');
    }
    for (const b of S.built) delete b.cellsHas;
    if (!S.keyAt && S.vault && !ex().keys[2] && !ex().vault[2] && S.lidEntry && M.k.puz) { LEVEL.pickups.push({ type: 'exkey', x: S.lidEntry[0], y: S.lidEntry[1] }); S.keyAt = [S.lidEntry[0], S.lidEntry[1], 0]; cnt('keyFallback'); }
    for (const r of S.rooms) { const b = r.box; Lt.push({ x: (b[0] + b[2]) / 2, y: (b[1] + b[3]) / 2, r: 5.2, i: 0.55, c: [0.85, 0.8, 0.95], nolos: false }); }
    if (FK.mark) { try { Lt.push(...doorLights(S)); } catch (e) { fail('doorLights', e); } }
    addLights(Lt, S);
  }
  // the corridor may leave the room from local column 2..5 of row 6; every prefab keeps those row-6 cells open.

  // ================================================================ EXP02: STAGES 3-5 (Blood Ossuary, Moonlit Courtyard, Gargoyle Belfry)
  // Same method as stage 2: prefab rooms stamped into free 9x9 grid slots AFTER generation, own RNG fnv(seed+':exp02:'+stage),
  // so the fight layout, spawns, foes and boss are untouched. Nothing on the main path is gated. ?exp02=0 (or ?exp02s3/s4/s5=0) = off.
  // Puzzles reuse the engine: jumps over pits, sinking/rising platforms (lid machinery), a held plate + gate, whip targets
  // (the skull-hook machinery) in an order, a false wall, keys + vault doors, the shrine and Ansel.
  // fndR: two new key-room puzzles (?fndR=0 master = fndQ; ?fndRplates=0 / ?fndRmural=0 each = that stage's old Bone/Plank/Glass hop room)
  //   plates (stages 5, 10): three floor stones - step on all three within 7 s and the stone gate to the Iron Key opens (stays open)
  //   mural  (stage 8):      three coloured stones - step on them in the colour order shown above the gate, left to right
  const FRQ = location.search || '', frz = k => new RegExp('[?&]' + k + '=0(&|$)').test(FRQ), FROFF = frz('fndR');
  const FRK = M.FRK = { plates: !FROFF && !frz('fndRplates'), mural: !FROFF && !frz('fndRmural') };
  const frKR = th => (th.st === 5 || th.st === 10) && FRK.plates ? 'plates' : th.st === 8 && FRK.mural ? 'mural' : th.keyR;
  const TH2 = {
    ossuary: { st: 3, fl: 0, fl2: 1, mar: 2, pit: 3, step: 8, ch: 3.2, warm: [1.0, 0.5, 0.3], pitc: [1.0, 0.15, 0.2], cool: [0.85, 0.75, 0.9], hop: 'rise', order: 'skull', keyR: 'climb' },
    courtyard: { st: 4, fl: 0, fl2: 1, mar: 5, pit: 6, grass: 3, hedge: 5, step: 11, ch: 3.4, warm: [1.0, 0.65, 0.35], pitc: [0.6, 0.7, 1.0], cool: [0.55, 0.7, 1.0], order: 'dial', keyR: 'climb' },
    belfry: { st: 5, fl: 0, fl2: 1, mar: 5, pit: 3, step: 3, ch: 3.6, warm: [1.0, 0.62, 0.3], pitc: [0.5, 0.35, 0.25], cool: [0.8, 0.75, 0.65], hop: 'crumble', order: 'bell' },
  };
  TH2.ossuary.keyR = 'hop'; TH2.belfry.keyR = 'hop';
  // exp03 (stages 6-8): same prefab method. Different mechanics from 3-5: a torch trial (whip all three within 12 s), a run gate (plate opens a gate for 3 s), dog skulls (whip left to right)
  TH2.arena = { st: 6, fl: 0, fl2: 1, mar: 5, pit: 9, step: 3, ch: 3.6, warm: [1.0, 0.6, 0.3], pitc: [1.0, 0.45, 0.15], cool: [0.9, 0.8, 0.6], hop: 'rise', isl: [[3, 4], [5, 4], [5, 2], [3, 2]], per: 4.4, order: 'torch', keyR: 'hop' };
  TH2.necropolis = { st: 7, fl: 0, fl2: 1, mar: 5, pit: 3, hedge: 1, step: 8, ch: 3.4, warm: [0.8, 0.9, 1.0], pitc: [0.4, 0.6, 0.9], cool: [0.6, 0.75, 1.0], order: 'run', keyR: 'climb' };
  TH2.kennels = { st: 8, fl: 0, fl2: 1, mar: 5, pit: 9, step: 8, ch: 3.6, warm: [1.0, 0.55, 0.25], pitc: [1.0, 0.3, 0.1], cool: [0.9, 0.7, 0.6], hop: 'crumble', isl: [[3, 4], [1, 4], [1, 2], [3, 2]], order: 'dog', keyR: 'hop' };
  // exp04 (stages 9-10): same prefab method. Fresh mechanics: stained-glass windows (whip the colour that matches the floor mosaic, which changes after every right hit),
  // soul chains (whip both hanging chains, any order). Stage 9 key room = pew climb; stage 10 key room = a zigzag of still soul-glass stones over a drop.
  TH2.cathedral = { st: 9, fl: 0, fl2: 1, mar: 5, pit: 2, step: 4, ch: 3.4, warm: [0.75, 0.5, 1.0], pitc: [0.6, 0.65, 1.0], cool: [0.6, 0.65, 1.0], order: 'glass', keyR: 'climb' };
  TH2.throne = { st: 10, fl: 0, fl2: 5, mar: 4, pit: 3, step: 4, ch: 3.4, warm: [0.72, 0.3, 1.0], pitc: [0.35, 1.0, 0.55], cool: [0.5, 1.0, 0.7], hop: 'still', isl: [[3, 4], [5, 4], [5, 2], [3, 2]], islft: 4, order: 'chain', keyR: 'hop' };
  const GLASSC = [[255, 60, 70], [70, 130, 255], [255, 205, 70]];   // red, blue, gold
  const T2 = {
    hop: { still: ['Soul-glass stones over a dark drop. They stay still.', 'Jump from stone to stone. The Iron Key is on the far side.'], rise: ['Bone islands in a blood pool. They sink in turn.', 'Watch the wave. Jump when the next one is up.'], crumble: ['Rotten planks over a drop. They give way.', 'Keep moving. Do not stop on the boards.'] },
    climb: ['Statue steps up to a balcony.', 'Climb, then RUN and JUMP the gap.'],
    order: { glass: ['Three coloured windows: red, blue and gold.', (DBG01 ? 'Read the plaque by the door, left to right. Whip the windows in that colour order.' : 'Whip the one that matches the wall plaque by the door.')], chain: ['Two soul chains hang from the ceiling.', 'Whip both chains. Any order. The door opens.'], torch: ['Three cold torches on the walls.', 'Light all three with the whip. Be quick!'], dog: ['Three dog skulls. Left, middle, right.', 'Whip them from left to right.'], skull: ['Three skulls in the wall. They sing in turn.', 'Whip them in the order they glow.'], bell: ['Three old bells: low, middle and high.', 'Whip them low, then middle, then high.'] },
    wrong: { glass: ['That is the wrong colour.', (DBG01 ? 'Check the plaque. Whip the windows in its order, left to right.' : 'Look at the wall plaque. Whip the window that matches it.')], dog: ['Woof. Wrong dog.', 'Start at the left one. Then go right.'], torch: ['The torches went out.', 'Too slow! Light all three together.'], skull: ['Wrong note. The skulls start over.', 'Watch them glow again.'], bell: ['Clang. Wrong order.', 'Low bell first. Then middle. Then high.'] },
    solved: { glass: ['THE WINDOWS SHINE', 'A stone wall slides away.'], chain: ['THE CHAINS GO SLACK', 'A hidden door opens.'], torch: ['THE TORCHES BLAZE', 'A stone wall slides away.'], dog: ['THE DOGS WAG THEIR TAILS', 'A hidden door opens.'], skull: ['THE CHOIR IS PLEASED', 'A bone wall sinks away.'], bell: ['THE BELLS RING TRUE', 'A panel slides open behind them.'] },
    dial: ['A pool of moonlight on the flagstones.', 'Stand in it. Hold still. Moons like patience.'],
    dialopen: ['THE HEDGE GATE OPENS', 'It stays open. The moon is in a good mood.'],
    fall: { 10: ['Down you go. The souls push you back up.', 'Jump from stone to stone.'], 9: ['Down you go. Up you come.', 'Climb the pew steps. Run. Then jump.'], 6: ['Ow. The sand pit spits you out.', 'The pillars sink in turn. Watch them.'], 7: ['Down you go. Up you come.', 'Climb the steps. Run. Then jump.'], 8: ['Hot! The cage tops give way.', 'Keep moving. Do not stop.'], 3: ['The blood pool spits you back out.', 'The islands sink in turn. Watch the wave.'], 5: ['You land in the dark. Ow.', 'The boards give way. Keep moving.'] },
    ansel: { 9: ['Ansel. Broken glass and rain. Pretty, though.', 'You found my candles and bells. Thank you, Dragomir.'], 10: ['Ansel. I stop here. Kings and I do not get on.', 'Go and bring the sun back. I will wait for you.'], 6: ['Ansel. A sandy room. I like it. Loud, though.', 'Bells? Oh, you found them. Three! Lovely.'], 7: ['Ansel. Quiet here. Just us and the old bones.', 'The moon is out. I like the moon.'], 8: ['Ansel. Dogs. Big ones. I stay over here.', 'We are nearly at the bottom. You are brave.'], 3: ['Ansel. Bones everywhere. None of them are mine.', 'Got my candles? Three would be lovely.'], 4: ['Right. I also lost the bells. I am like this.', 'Three bells. They are loud, at least.'], 5: ['Ansel again. This tower is all stairs and teeth.', 'One more bell up here. Mind the gargoyles.'] },
    quip: { 9: ["Valcor's still on duty. I would have gone home.", 'Mind the broken glass. I stepped on some. Still hurts.'], 10: ["That's him. Try not to kneel. He loves that.", 'When the sun comes back, I want to see it. Promise?'], 6: ['The big horned one is grumpy. Just a bit.', 'I heard the crowd cheer once. It was for him.'], 7: ['The witch is old and sad. And a bit rude.', 'A candle, a bell, a moon. I collect things.'], 8: ['Three heads. Three times the barking.', 'Good dogs? Hmm. No. But loud ones.'], 3: ['All these bones, and not one of them is useful.', 'That big one is several people. Awkward at parties.'], 4: ["Silver's for the wolf. I haven't got any. Typical.", "If it howls, it's not the wind. I checked the wind."], 5: ["Don't trust the statues. One of them blinked at me.", 'I rang a bell once. The whole loft tried to eat me.'] },
    errand2: ["ANSEL'S BELLS", 'Find his three lost bells. One a floor, roughly.'],
    end10: ['ANSEL WAVES GOODBYE', 'Thank you for everything, Dragomir. Go get the sun.'],
    act2: ['ANSEL RINGS HIS BELLS', 'All three. Ding, dong, dang. Thanks, Dragomir.'],
    act1: ["ANSEL'S THREE CANDLES", 'He lights all three. Warm, for once. Thanks, Dragomir.'],
    act1p: n => ['ANSEL COUNTS CANDLES: ' + n + ' OF 3', 'Still brighter in here. Thanks for trying.'],
    bell: n => ["ANSEL'S BELL  " + n + ' / 3', n >= 3 ? 'All three. He will ring them badly. Forever.' : 'Small, cracked, still rings. Keep it.'],
  };
  if (S30PUZ) { T2.order.chain = [T2.order.chain[0], 'Watch them glow. Whip them in that order.']; T2.wrong.chain = ['The chains go still. Wrong order.', 'Watch which chain glows first.']; }   // fndS30 puz
  M.T2 = T2;
  // dbg01 (Pixel QA B4): per-stage room tips instead of another stage's theme
  const HOPTIP = { 6: ['Pillars in a sand pit. They sink in turn.', 'Watch the wave. Jump when the next one is up.'], 8: ['Cage tops over a drop. They give way.', 'Keep moving.'] };
  const CLIMBTIP = { 7: ['Tomb steps up to a ledge.', 'Climb, then RUN and JUMP the gap.'], 9: ['Pew steps up to the balcony.', 'Climb, then RUN and JUMP the gap.'] };
  PICK.exbell = { tex: 'p_bell', h: 0.42, gc: [255, 210, 120], f(p) {
    const E = ex(); E.bells = E.bells || {}; E.bells[stageOf()] = 1; const n = Object.keys(E.bells).length; const t = T2.bell(n); toast(t[0], t[1], '#ffd890', 3.6);
    tone(523, 0.12, 1.6); try { SFX.play('glint'); } catch (e) { } row(stageOf(), 'bell'); cnt('bell'); return true; } };
  function tone(f, v, dur) { try { if (SFX.ctx && !SFX.muted && typeof SFX.bell === 'function') SFX.bell(SFX.ctx.currentTime, f, dur || 1.2, v); } catch (e) { } }
  function fillRoom(S, X, u0, v0, u1, v1, fh, ch, ft) { for (let v = v0; v <= v1; v++) for (let u = u0; u <= u1; u++) { const [x, y] = X.c(u, v); cellSet(S, x, y, fh, ch, typeof ft === 'function' ? ft(u, v) : ft, 0); } }
  function okRow6(S, X, u0, u1) { for (let v = 0; v <= 6; v++) for (let u = u0; u <= u1; u++) { const [x, y] = X.c(u, v); const i = I(x, y); if (S.cells.has(i) && !SOLID[i] && Math.abs(FH[i]) < 0.05) S.doorOK.add(i); } }
  // P: Bone Islands (rise: they sink and rise in a forward wave) / Rotten Planks (crumble: they give way under you) -> the Iron Key
  function stampHop(S, X, th) {
    const Lt = [], ch = th.ch + 0.2, ISL = th.isl || [[3, 4], [5, 4], [5, 2]], rise = th.hop === 'rise', still = th.hop === 'still';
    for (let v = 0; v <= 6; v++) for (let u = 0; u <= 6; u++) {
      const [x, y] = X.c(u, v), k = ISL.findIndex(q => q[0] === u && q[1] === v);
      if (v === 6) cellSet(S, x, y, 0, ch, th.fl2, 0);
      else if (v === 0 && u >= 2) cellSet(S, x, y, 0, ch, th.mar, 0);
      else if (k >= 0) { cellSet(S, x, y, 0, ch, th.islft != null ? th.islft : th.fl, 0, th.step); if (!still) S.lids.push({ i: I(x, y), x, y, st: 'up', t: 0, h: 0, cyc: rise ? { per: th.per || 3.9, ph: -0.55 * k } : null }); }
      else { cellSet(S, x, y, -1.2, ch, th.pit, 0); S.pits.push(I(x, y)); }
    }
    for (let u = 0; u <= 6; u++) { const [x, y] = X.c(u, 6); S.doorOK.add(I(x, y)); }
    const ks = X.p(2.6, 0.55); S.keySpot = [ks[0], ks[1], 0]; S.tokSpot = X.p(6.4, 0.55);
    const ent = X.p(3.5, 6.45); const tp = X.p(3.5, 6.5); S.tips.push({ x: tp[0], y: tp[1], r: 1.5, t: (DBG01 && HOPTIP[th.st]) || T2.hop[th.hop] });
    const b = boxOf(X, 0, 0, 6, 6); S.zones.push({ box: b, pit: true, entry: ent, back: ent }); S.rooms.push({ id: 'hop', box: b, kind: 'puzzle', entry: ent });
    for (const [u, v] of [[1.5, 3.5], [4.5, 3.0], [3.5, 1.5]]) { const [x, y] = X.p(u, v); Lt.push({ x, y, r: 2.8, i: rise ? 0.9 : still ? 1.0 : 0.5, c: th.pitc }); }
    if (still) for (const [u, v] of ISL.map(q => [q[0] + 0.5, q[1] + 0.5])) { const [x, y] = X.p(u, v); Lt.push({ x, y, r: 1.8, i: 1.0, c: [0.55, 1.0, 0.75] }); }
    for (const [u, v] of ISL.map(q => [q[0] + 0.5, q[1] + 0.5])) { const [x, y] = X.p(u, v); Lt.push({ x, y, r: 1.3, i: 0.7, c: [1.0, 0.75, 0.45] }); }
    { const [x, y] = X.p(3.5, 6.3); Lt.push({ x, y, r: 3.4, i: 1.1, c: th.warm, flicker: true }); }
    { const [x, y] = X.p(4.4, 0.45); Lt.push({ x, y, r: 3.2, i: 1.1, c: th.warm, flicker: true }); }
    { const [x, y] = X.p(6.6, 6.6); S.spr.push({ k: 'candelabra', x, y }); }
    S.hopEntry = ent; (S.route = S.route || {}).hop = [[3.5, 6.5], ...ISL.map(q => [q[0] + 0.5, q[1] + 0.5]), [ISL[ISL.length - 1][0] + 0.5, 0.5], [2.6, 0.55]].map(q => X.p(q[0], q[1])); return Lt;
  }
  // P: Statue Steps / Charnel Ledge: 0.42 / 0.84 / 1.26 up the east side, a 2-tile gap at the top, a balcony with the Iron Key
  function stampClimb(S, X, th) {
    const Lt = [], ch = th.ch + 0.4;
    fillRoom(S, X, 0, 0, 6, 6, 0, ch, (u, v) => v >= 5 ? th.fl2 : th.fl);
    for (const [u, v, h] of [[6, 5, 0.42], [6, 4, 0.84], [6, 3, 1.26], [6, 2, 1.26], [6, 1, 1.26], [6, 0, 1.26], [0, 0, 1.26], [1, 0, 1.26], [2, 0, 1.26], [3, 0, 1.26], [0, 1, 1.26], [1, 1, 1.26], [2, 1, 1.26], [3, 1, 1.26]]) { const [x, y] = X.c(u, v); cellSet(S, x, y, h, ch, u <= 3 ? th.mar : th.fl, 0, th.step); }
    okRow6(S, X, 0, 5);
    const ks = X.p(0.6, 0.6); S.keySpot = [ks[0], ks[1], 1.26]; S.tokSpot = X.p(2.6, 0.6);
    const tp = X.p(4.5, 6.4); S.tips.push({ x: tp[0], y: tp[1], r: 1.6, t: (DBG01 && CLIMBTIP[th.st]) || T2.climb });
    const b = boxOf(X, 0, 0, 6, 6); S.rooms.push({ id: 'climb', box: b, kind: 'puzzle', entry: X.p(3.5, 6.4) });
    { const [x, y] = X.p(1.5, 0.9); Lt.push({ x, y, r: 3.2, i: 1.0, c: th.cool }); }
    { const [x, y] = X.p(5.0, 4.5); Lt.push({ x, y, r: 4.2, i: 0.9, c: th.warm, flicker: true }); }
    { const [x, y] = X.p(4.5, 1.0); Lt.push({ x, y, r: 2.2, i: 0.6, c: [1.0, 0.8, 0.4] }); }
    { const [x, y] = X.p(0.5, 6.5); S.spr.push({ k: 'candelabra', x, y }); }
    (S.route = S.route || {}).climb = [[6.5, 6.5], [6.5, 5.5], [6.5, 4.5], [6.5, 3.5], [6.5, 1.5], [3.5, 1.5], [0.6, 0.6]].map(q => X.p(q[0], q[1]));
    return Lt;
  }
  // P: Skull Choir (whip three wall skulls in the order they glow) / Three Bells (whip low, middle, high) -> a false wall -> token + lore
  function stampOrder(S, X, th, R) {
    const E = ex(), st = th.st, Lt = [], kind = th.order, ch = kind === 'bell' ? 3.9 : th.ch, rpg = M.k.rpg;
    fillRoom(S, X, 1, 1, 5, 6, 0, ch, (u, v) => v >= 5 ? th.fl2 : (v <= 2 ? th.mar : th.fl));
    const [fx, fy] = X.c(3, 0); wallSet(S, fx, fy, 12); const [nx, ny] = X.c(3, -1); cellSet(S, nx, ny, 0, 2.4, th.mar, 0);
    let pos; if (kind === 'skull') pos = [[1.06, 2.6, 1.45], [5.94, 2.6, 1.45], [4.6, 1.06, 1.45]];
    else if (kind === 'glass') pos = [[1.06, 2.6, 1.75], [5.94, 2.6, 1.75], [3.5, 1.06, 1.75]];   // three windows on the walls (left, right, back)
    else if (kind === 'chain') pos = [[2.0, 2.8, 2.35], [5.0, 2.8, 2.35]];   // two soul chains hanging from the ceiling
    else { const zs = kind === 'bell' ? [1.55, 2.25, 2.95] : [2.1, 2.1, 2.1], o = [0, 1, 2]; for (let i = 2; i > 0; i--) { const j = (R() * (i + 1)) | 0; const t = o[i]; o[i] = o[j]; o[j] = t; } pos = [[2.0, 2.8, zs[o[0]]], [3.5, 3.9, zs[o[1]]], [5.0, 2.8, zs[o[2]]]]; }
    const hooks = pos.map(([u, v, z], n) => { const [x, y] = X.p(u, v); return { id: 'exorder', ex: 1, kind, x, y, z, range: kind === 'bell' ? 5.4 : 4.8, minZ: -9, n, lit: false, swing: 0 }; });
    // glass: each window gets its own colour (0 red, 1 blue, 2 gold), shuffled, so the answer is never "left to right"
    if (kind === 'glass') { const c = [0, 1, 2]; for (let i = 2; i > 0; i--) { const j = (R() * (i + 1)) | 0; const t = c[i]; c[i] = c[j]; c[j] = t; } hooks.forEach((h, i) => { h.col = c[i]; }); }
    let seq; if (kind === 'glass') { seq = [0, 1, 2]; for (let i = 2; i > 0; i--) { const j = (R() * (i + 1)) | 0; const t = seq[i]; seq[i] = seq[j]; seq[j] = t; } } else if (kind === 'bell') seq = [0, 1, 2].sort((a, b) => hooks[a].z - hooks[b].z); else if (kind === 'torch') seq = [0, 1, 2]; else if (kind === 'dog') seq = [0, 1, 2].sort((a, b) => pos[a][0] - pos[b][0]); else { seq = [0, 1, 2]; for (let i = 2; i > 0; i--) { const j = (R() * (i + 1)) | 0; const t = seq[i]; seq[i] = seq[j]; seq[j] = t; } }
    if (S30PUZ && kind === 'chain') seq = seq.filter(i => i < 2);   // fndS30 puz: the two chains get a real order (same RNG draws)
    if (kind === 'bell') hooks.forEach(h => { h.rank = seq.indexOf(h.n); });
    const solved = !!E.used['ord' + st];
    if (M.k.puz && !solved) for (const h of hooks) S.hooks.push(h);
    const items = []; const tk = X.p(3.3, -0.5);
    if (rpg) { if (kind === 'skull' && !E.tokens[st]) items.push({ type: 'excandle', x: tk[0], y: tk[1] }); if ((kind === 'bell' || kind === 'torch') && !(E.bells && E.bells[st])) items.push({ type: 'exbell', x: tk[0], y: tk[1] }); }
    if (kind === 'dog' || kind === 'glass' || kind === 'chain') items.push({ type: 'shards', amt: (S30PUZ && st >= 7) ? Math.min(10, st + 1) : (kind === 'chain' ? 4 : 6), x: tk[0], y: tk[1] });
    let mosaic = null, plaque = null;
    if (kind === 'glass') {   // the floor mosaic: three coloured tiles by the entry, read left to right
      const u = X.p(1, 0), u2 = X.p(2, 0); let dx = u2[0] - u[0], dy = u2[1] - u[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
      const c = X.p(3.5, 5.3); mosaic = [-1, 0, 1].map(k => [c[0] + dx * k * 0.95, c[1] + dy * k * 0.95]);
      // exp04: the colour clue as a wall plaque on the LEFT side wall near the entry (seen when the player steps in and looks into the room)
      const P0 = X.p(1.08, 5.0), back = X.p(3.5, 1.0), ent = X.p(3.5, 6.0);
      const rx = -(back[1] - ent[1]), ry = back[0] - ent[0];   // the player's right-hand direction when facing into the room
      const side = (P0[0] - ent[0]) * rx + (P0[1] - ent[1]) * ry < 0 ? 1.08 : 5.92;
      const w = X.p(side, 5.0), nx = side < 3 ? 1 : -1;   // nx: inward normal along local u
      const q = X.p(side + nx * 0.12, 5.0);
      plaque = { x: q[0], y: q[1], z: 0.45, ax: [dx, dy] };
      // keep the pips in reading order left to right: order them along the player's right vector
      plaque.flip = (dx * rx + dy * ry) < 0;
    }
    S.order = { kind, seq, got: 0, solved, wall: [fx, fy], niche: [nx, ny], hooks, items, demo: 0, errT: 0, blink: -1, ft: th.mar, mosaic, plaque };
    if (items.length && kind !== 'dog' && kind !== 'glass' && kind !== 'chain') S.tokenPos = tk; S.orderLore = X.p(3.7, -0.45);
    const tp = X.p(3.5, 6.4); S.tips.push({ x: tp[0], y: tp[1], r: 1.6, t: T2.order[kind], need: () => !S.order.solved });
    (S.route = S.route || {}).order = [[3.5, 5.5], [3.5, 2.5], [3.5, 0.5], [3.3, -0.5]].map(q => X.p(q[0], q[1]));
    const b = boxOf(X, 1, -1, 5, 6); S.rooms.push({ id: 'order', box: b, kind: 'puzzle', entry: X.p(3.5, 6.4) });
    okRow6(S, X, 1, 5);
    { const [x, y] = X.p(3.5, 3.5); Lt.push({ x, y, r: 4.4, i: 0.95, c: th.warm, flicker: true }); }
    { const [x, y] = X.p(3.5, -0.5); Lt.push({ x, y, r: 1.8, i: 0.9, c: [1.0, 0.8, 0.4] }); }
    for (const h of hooks) Lt.push({ x: h.x, y: h.y, r: 1.6, i: 0.6, c: kind === 'bell' ? [1.0, 0.8, 0.45] : kind === 'torch' ? [1.0, 0.6, 0.25] : [0.3, 1.0, 0.45] });
    { const [x, y] = X.p(1.45, 5.6); S.spr.push({ k: 'candelabra', x, y }); }
    return Lt;
  }
  // P: Moon Dial: hold still in the moonlight pool for 1.5 s -> the hedge gate opens for good -> the bell + lore in a little garden
  function stampDial(S, X, th) {
    const E = ex(), st = th.st, Lt = [], ch = th.ch, rpg = M.k.rpg;
    fillRoom(S, X, 1, 3, 5, 6, 0, ch, (u, v) => v >= 5 ? th.fl2 : th.fl);
    fillRoom(S, X, 1, 0, 5, 1, 0, ch, th.grass != null ? th.grass : th.fl);
    for (let u = 0; u <= 6; u++) if (u !== 3) { const [x, y] = X.c(u, 2); wallSet(S, x, y, th.hedge != null ? th.hedge : 0); }
    const [gx, gy] = X.c(3, 2); wallSet(S, gx, gy, 7);
    const [px, py] = X.c(3, 4); cellSet(S, px, py, 0.04, ch, th.mar, 0);
    const open = !!E.used['dial' + st];
    S.gates.push({ id: 'dial', x: gx, y: gy, ch, state: 'closed', t: 0, dur: 1e9, ft: th.fl, wt: 7, inside: boxOf(X, 1, 0, 5, 1), latched: false, perm: true, msg: T2.dialopen, wasOpen: open });
    S.plates.push({ x: px, y: py, gate: 'dial', down: false, hold: 1.5, ht: 0 });
    const tk = X.p(2.4, 0.6); if (rpg && !(E.bells && E.bells[st])) { S.tokenPos = tk; LEVEL.pickups.push({ type: 'exbell', x: tk[0], y: tk[1] }); }
    S.orderLore = X.p(4.6, 0.6);
    const tp = X.p(3.5, 6.4); S.tips.push({ x: tp[0], y: tp[1], r: 1.7, t: T2.dial, need: () => !S.gates.some(g => g.id === 'dial' && g.state === 'open') });
    S.rooms.push({ id: 'dial', box: boxOf(X, 1, 0, 5, 6), kind: 'puzzle', entry: X.p(3.5, 6.4) });
    okRow6(S, X, 1, 5);
    { const [x, y] = X.p(3.5, 4.5); Lt.push({ x, y, r: 2.4, i: 1.2, c: [0.6, 0.75, 1.0] }); }
    { const [x, y] = X.p(3.5, 5.6); Lt.push({ x, y, r: 4.0, i: 0.6, c: th.warm, flicker: true }); }
    { const [x, y] = X.p(3.5, 0.8); Lt.push({ x, y, r: 3.4, i: 0.95, c: [0.55, 0.7, 1.0] }); }
    { const [x, y] = X.p(1.45, 0.45); S.spr.push({ k: 'candelabra', x, y }); }
    S.dial = { x: px + 0.5, y: py + 0.5 }; (S.route = S.route || {}).dial = [[3.5, 6.4], [3.5, 4.5], [3.5, 2.5], [2.4, 0.6], [4.6, 0.6]].map(q => X.p(q[0], q[1]));
    return Lt;
  }
  // P: Run Gate (stage 7): step on the moon-stone and a gate opens for only 3 s. Run through; once you are inside it stays open. A lore page + a few shards wait in the garden.
  function stampRun(S, X, th) {
    const E = ex(), st = th.st, Lt = [], ch = th.ch;
    fillRoom(S, X, 1, 3, 5, 6, 0, ch, (u, v) => v >= 5 ? th.fl2 : th.fl);
    fillRoom(S, X, 1, 0, 5, 1, 0, ch, th.fl2);
    for (let u = 0; u <= 6; u++) if (u !== 3) { const [x, y] = X.c(u, 2); wallSet(S, x, y, th.hedge != null ? th.hedge : 0); }
    const [gx, gy] = X.c(3, 2); wallSet(S, gx, gy, 7);
    const [px, py] = X.c(1, 5); cellSet(S, px, py, 0.04, ch, th.mar, 0, th.step);
    const open = !!E.used['run' + st];
    S.gates.push({ id: 'run', x: gx, y: gy, ch, state: 'closed', t: 0, dur: S30GATE ? S30GD : 3.2, ft: th.fl2, wt: 7, inside: boxOf(X, 1, 0, 5, 1), latched: false, wasOpen: open, label: 'RUN GATE', msg: ['THE GATE OPENS. RUN!', (S30GATE ? 'It shuts again in ' + Math.round(S30GD) + ' seconds.' : 'It shuts again in 3 seconds.')] });
    S.plates.push({ x: px, y: py, gate: 'run', down: false });
    S.runBox = boxOf(X, 1, 0, 5, 1); S.runGift = X.p(2.4, 0.6);
    S.orderLore = X.p(4.6, 0.6);
    const tp = X.p(3.5, 6.4); S.tips.push({ x: tp[0], y: tp[1], r: 1.7, t: ['A moon-stone on the floor, far from the gate.', 'Step on it, then RUN through the gate!'], need: () => !S.gates.some(g => g.id === 'run' && g.latched) });
    S.rooms.push({ id: 'run', box: boxOf(X, 1, 0, 5, 6), kind: 'puzzle', entry: X.p(3.5, 6.4) });
    okRow6(S, X, 1, 5);
    { const [x, y] = X.p(1.5, 5.5); Lt.push({ x, y, r: 1.8, i: 1.0, c: [0.6, 0.75, 1.0] }); }
    { const [x, y] = X.p(3.5, 4.0); Lt.push({ x, y, r: 4.0, i: 0.6, c: th.warm, flicker: true }); }
    { const [x, y] = X.p(3.5, 0.8); Lt.push({ x, y, r: 3.4, i: 0.95, c: [0.6, 0.75, 1.0] }); }
    { const [x, y] = X.p(5.5, 6.5); S.spr.push({ k: 'candelabra', x, y }); }
    (S.route = S.route || {}).run = [[3.5, 6.4], [1.5, 5.5], [3.5, 3.5], [3.5, 1.5], [2.4, 0.6], [4.6, 0.6]].map(q => X.p(q[0], q[1]));
    return Lt;
  }
  // fndR P: Stone Plates / Colour Plates -> a stone gate -> the Iron Key (+ the token spot)
  const FRT = {
    plates: { tip: ['Three stones in the floor. A gate at the back.', 'Step on all three before they go dark.'], slow: ['The stones go dark.', 'Too slow. Step on all three, quickly.'], open: ['THE STONE GATE OPENS', 'It stays open. The Iron Key is inside.'] },
    mural: { tip: ['Three coloured stones. Three colours above the gate.', 'Step on the stones in that order, left to right.'], wrong: ['Wrong colour. The stones go dark.', 'Look above the gate. Left to right.'], open: ['THE STONE GATE OPENS', 'It stays open. The Iron Key is inside.'] },
  };
  function stampPlates(S, X, th, kind, R) {
    const E = ex(), st = th.st, Lt = [], ch = th.ch;
    fillRoom(S, X, 0, 3, 6, 6, 0, ch, (u, v) => v >= 5 ? th.fl2 : th.fl);
    fillRoom(S, X, 1, 0, 5, 1, 0, ch, th.mar);
    for (let u = 0; u <= 6; u++) if (u !== 3) { const [x, y] = X.c(u, 2); wallSet(S, x, y, 0); }
    const [gx, gy] = X.c(3, 2); wallSet(S, gx, gy, 7);
    const open = !!E.used['fpl' + st];
    const g = { id: 'fpl', x: gx, y: gy, ch, state: 'closed', t: 0, dur: 1e9, ft: th.mar, wt: 7, inside: boxOf(X, 1, 0, 5, 1), latched: false, perm: true, wasOpen: open, label: 'STONE GATE', msg: FRT[kind].open };
    S.gates.push(g);
    const pos = [[1, 3], [5, 3], [3, 5]];
    const pls = pos.map(([u, v], n) => { const [x, y] = X.c(u, v); cellSet(S, x, y, 0.04, ch, th.mar, 0, th.step); const pl = { x, y, gate: 'fpl', down: false, multi: kind, n, lit: open, col: kind === 'mural' ? GLASSC[n] : null }; S.plates.push(pl); return pl; });
    let seq = [0, 1, 2]; if (kind === 'mural') for (let i = 2; i > 0; i--) { const j = (R() * (i + 1)) | 0; const t = seq[i]; seq[i] = seq[j]; seq[j] = t; }
    const mural = kind === 'mural' ? seq.map((n, k) => { const [x, y] = X.p(2.8 + 0.7 * k, 3.3); return { x, y, z: 1.2, c: GLASSC[n] }; }) : null;
    S.fpz = { kind, pls, seq, got: 0, t: 0, g, mural, st };
    const ks = X.p(3.5, 0.55); S.keySpot = [ks[0], ks[1], 0]; S.tokSpot = X.p(1.6, 0.6);
    const tp = X.p(3.5, 6.4); S.tips.push({ x: tp[0], y: tp[1], r: 1.7, t: FRT[kind].tip, need: () => g.state !== 'open' });
    S.rooms.push({ id: kind === 'mural' ? 'fmural' : 'fplates', box: boxOf(X, 0, 0, 6, 6), kind: 'puzzle', entry: X.p(3.5, 6.4) });
    okRow6(S, X, 0, 6);
    for (const [u, v] of pos) { const [x, y] = X.p(u + 0.5, v + 0.5); Lt.push({ x, y, r: 1.6, i: 0.8, c: [1.0, 0.8, 0.45] }); }
    { const [x, y] = X.p(3.5, 5.6); Lt.push({ x, y, r: 4.0, i: 0.7, c: th.warm, flicker: true }); }
    { const [x, y] = X.p(3.5, 0.8); Lt.push({ x, y, r: 3.2, i: 0.95, c: th.cool }); }
    { const [x, y] = X.p(6.5, 6.5); S.spr.push({ k: 'candelabra', x, y }); }
    (S.route = S.route || {})[kind] = [[3.5, 6.4], ...(kind === 'mural' ? seq.map(n => pos[n]) : [[3, 5], [1, 3], [5, 3]]).map(q => [q[0] + 0.5, q[1] + 0.5]), [3.5, 2.5], [3.5, 0.6]].map(q => X.p(q[0], q[1]));
    return Lt;
  }
  function fpTick(S, dt) {
    const F = S.fpz; if (!F) return;
    if (F.g.state === 'open') { for (const pl of F.pls) pl.lit = true; return; }
    const E = ex();
    const reset = (pl, why) => { for (const q of F.pls) q.lit = false; F.got = 0; F.t = 0; try { sparks(pl.x + 0.5, pl.y + 0.5, 0.3, 16, RGB(255, 60, 60)); SFX.play('block', 0.5); } catch (e) { } G.shake += 1; const m = FRT[F.kind][why]; toast(m[0], m[1], '#ffb0a0', 2.4); cnt('fpReset'); };
    if (F.t > 0) { F.t -= dt; if (F.t <= 0 && F.got > 0 && F.got < 3) reset(F.pls[0], 'slow'); }
    for (const pl of F.pls) {
      const i = I(pl.x, pl.y), on = Math.floor(P.x) === pl.x && Math.floor(P.y) === pl.y && P.z - FH[i] < 0.15;
      if (!on) { if (pl.down) { pl.down = false; FH[i] = 0.04; } continue; }
      if (pl.down) continue; pl.down = true; FH[i] = 0;
      if (pl.lit) continue;
      if (F.kind === 'mural' && pl.n !== F.seq[F.got]) { reset(pl, 'wrong'); continue; }
      pl.lit = true; F.got++; tone(523 + 131 * F.got, 0.12, 1.2); try { SFX.play('block', 0.4); sparks(pl.x + 0.5, pl.y + 0.5, 0.3, 10, RGB(120, 255, 170)); } catch (e) { }
      if (F.got === 1 && F.kind === 'plates') F.t = 7;
      if (F.got >= 3) { F.t = 0; F.g.latched = true; openGate(F.g); E.used['fpl' + S.st] = 1; tone(659, 0.12, 2.0); row(S.st, F.kind); cnt('fpSolved'); }
    }
  }
  M.fpz = () => { const S = L(); return S && S.fpz ? { kind: S.fpz.kind, seq: S.fpz.seq, got: S.fpz.got, open: S.fpz.g.state, route: S.route && S.route[S.fpz.kind], plates: S.fpz.pls.map(p => [p.x, p.y, p.lit]), key: S.keySpot, keyAt: S.keyAt, gate: [S.fpz.g.x, S.fpz.g.y] } : null; };
  // B: the stage's rest room: Wayside Shrine + Ansel + the vault door (a 3-cell nook in the slot border). combo = also a small stair with the key.
  function stampRest(S, X, th, combo) {
    const E = ex(), st = th.st, Lt = [], ch = th.ch, rpg = M.k.rpg, puz = M.k.puz;
    fillRoom(S, X, 0, 0, 5, 6, 0, ch, (u, v) => v >= 5 ? th.fl2 : (v <= 2 && u >= 3 ? th.mar : th.fl));
    if (puz) {
      const [gx, gy] = X.c(6, 2); const vw = vaultWT(); wallSet(S, gx, gy, vw == null ? 7 : vw);
      for (const v of [1, 2, 3]) { const [x, y] = X.c(7, v); cellSet(S, x, y, 0, 2.6, th.mar, 0); }
      const sh = st === 10 ? 30 : 8 + 2 * st, a1 = X.p(7.5, 1.6), a2 = X.p(7.5, 2.5), a3 = X.p(7.5, 3.4);
      const contents = (st === 5 || st === 8) ? [{ type: 'exvault', x: a2[0], y: a2[1] }, { type: 'shards', amt: sh, x: a1[0], y: a1[1] }] : [{ type: 'shards', amt: sh, x: a2[0], y: a2[1] }];
      S.vault = { x: gx, y: gy, open: !!E.vault[st], ch: 2.6, ft: th.mar, wt: WT[I(gx, gy)], told: false, contents };
      S.restLore = a3; S.rooms.push({ id: 'nook', box: boxOf(X, 7, 1, 7, 3), kind: 'vault', entry: X.p(5.5, 2.5) });
      { const [x, y] = X.p(7.5, 2.5); Lt.push({ x, y, r: 2.4, i: 1.1, c: [0.75, 0.45, 1.0] }); }
      if (combo) {
        for (const [u, v, h] of [[0, 5, 0.42], [0, 4, 0.84], [0, 3, 1.26], [0, 2, 1.26], [1, 2, 1.26]]) { const [x, y] = X.c(u, v); cellSet(S, x, y, h, ch, th.mar, 0, th.step); }
        const ks = X.p(0.55, 2.5); S.keySpot = [ks[0], ks[1], 1.26]; S.tokSpot = X.p(1.5, 2.5);
        const tp = X.p(1.5, 6.3); S.tips.push({ x: tp[0], y: tp[1], r: 1.5, t: (DBG01 && CLIMBTIP[th.st]) || T2.climb });
      }
    } else S.restLore = X.p(0.6, 4.4);
    if (rpg) {
      const sp = X.p(4.2, 1.4); S.shrine = { x: sp[0], y: sp[1], used: !!E.shrine[st], hold: 0, cool: 0 };
      const ap = X.p(combo ? 2.6 : 1.5, combo ? 0.9 : 1.6); S.ansel = { x: ap[0], y: ap[1], lines: T2.ansel[st], quips: T2.quip[st], first: false, st };
    }
    for (let v = 0; v <= 6; v++) for (let u = 0; u <= 5; u++) { const [x, y] = X.c(u, v); if (Math.abs(FH[I(x, y)]) < 0.05) S.doorOK.add(I(x, y)); }
    { const [x, y] = X.p(2.6, 2.6); Lt.push({ x, y, r: 4.6, i: 1.05, c: th.warm, flicker: true }); }
    { const [x, y] = X.p(1.5, 1.5); Lt.push({ x, y, r: 2.4, i: 0.7, c: [0.6, 0.85, 1.0] }); }
    { const [x, y] = X.p(combo ? 5.5 : 0.45, 0.45); S.spr.push({ k: 'candelabra', x, y }); }
    (S.route = S.route || {}).rest = [[3.5, 6.4], [5.5, 2.5], [7.5, 2.5], [7.5, 1.6], [7.5, 3.4], [0.55, 5.5], [0.55, 4.5], [0.55, 3.5], [0.55, 2.5]].map(q => X.p(q[0], q[1]));
    const b = boxOf(X, 0, 0, 5, 6); S.zones.push({ box: b, breather: true, name: 'rest' }); S.rooms.push({ id: 'rest', box: b, kind: 'breather', entry: X.p(3.5, 6.4) });
    return Lt;
  }
  function buildDeep(S, th) {
    const st = th.st, R = mul(fnv((RUN.seed | 0) + ':exp02:' + st));
    const path = (LEVEL.rooms || []).filter(r => r.kind === 'path');
    const s0 = LEVEL.start, gp = LEVEL.gatePath || [0, 0];
    const roomAt = (x, y) => (LEVEL.rooms || []).find(r => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1);
    const gd = LEVEL.doors && LEVEL.doors.gate;
    const avoid = (x, y) => Math.hypot(x + 0.5 - s0.x, y + 0.5 - s0.y) < 5.5 || Math.hypot(x + 0.5 - gp[0], y + 0.5 - gp[1]) < 4.5 || (gd && Math.hypot(x - gd.x, y - gd.y) < 4.5) || (roomAt(x, y) && roomAt(x, y).style === 'start')
      || (S.cells.has(I(x, y)) && !S.doorOK.has(I(x, y)));
    const pidx = (x, y) => { let best = 0, bd = 1e9; path.forEach((r, k) => { const d = Math.hypot((r.x0 + r.x1) / 2 - x, (r.y0 + r.y1) / 2 - y); if (d < bd) { bd = d; best = k; } }); return best; };
    const n = path.length || 1, usedSlots = new Set();
    // never north of the boss gate row (the crypt gate seals on P.y < gate.y - 0.4 once open)
    const gy = gd ? gd.y : -99;
    let EXT = false;   // fndA: extended search (every free 9x9 spot on the map, not just the 5x5 grid; longer corridors)
    function candsX(maxLen) {
      const main = mainRegion(), out = [];
      for (let sy = 1; sy <= MH - SS - 2; sy++) for (let sx = 1; sx <= MW - SS - 2; sx++) {
        if (sy <= gy + 1 || !slotFreeAt(sx, sy)) continue; const doors = findDoorAt(sx, sy, main, avoid, maxLen); if (!doors.length) continue;
        const door = doors[(R() * Math.min(doors.length, 3)) | 0]; const mine = S.cells.has(I(door.tgt[0], door.tgt[1]));
        const k = mine ? (S.built.find(b => b.cellsHas && b.cellsHas(I(door.tgt[0], door.tgt[1]))) || { k: pidx(door.tgt[0], door.tgt[1]) }).k : pidx(door.tgt[0], door.tgt[1]);
        const rm = roomAt(door.tgt[0], door.tgt[1]);
        out.push({ cx: -1, cy: -1, sx, sy, door, k, mine, elite: !!(rm && rm.kind === 'elite'), r: R(), len: door.cells.length });
      }
      if (!out.length && (maxLen || 8) < 13) return candsX(13);
      if (!out.length && (maxLen || 8) < 20) return candsX(20);
      return out;
    }
    function cands(maxLen) {
      if (EXT) return candsX(maxLen);
      const main = mainRegion(), out = [];
      for (let cy = 0; cy < 5; cy++) for (let cx = 0; cx < 5; cx++) {
        if (usedSlots.has(cx + ',' + cy) || !slotFree(cx, cy) || OY + cy * SS <= gy + 1) continue; const doors = findDoor(cx, cy, main, avoid, maxLen); if (!doors.length) continue;
        const door = doors[(R() * Math.min(doors.length, 3)) | 0]; const mine = S.cells.has(I(door.tgt[0], door.tgt[1]));
        const k = mine ? (S.built.find(b => b.cellsHas && b.cellsHas(I(door.tgt[0], door.tgt[1]))) || { k: pidx(door.tgt[0], door.tgt[1]) }).k : pidx(door.tgt[0], door.tgt[1]);
        const rm = roomAt(door.tgt[0], door.tgt[1]);
        out.push({ cx, cy, door, k, mine, elite: !!(rm && rm.kind === 'elite'), r: R() });
      }
      if (!out.length && !maxLen) return cands(13);
      return out;
    }
    M.lastCands = cands().length;
    const KR = frKR(th), PZ = th.order;
    const T3 = [[[KR, 0.45], [PZ, 0.75], ['rest', 0.3]], [[PZ, 0.75], [KR, 0.45], ['rest', 0.3]], [['rest', 0.3], [KR, 0.45], [PZ, 0.75]]], T2p = [[[KR, 0.45], ['rest', 0.3]], [['rest', 0.3], [KR, 0.45]], [['combo', 0.4]]];
    // fndA: the pin's tries first (identical result wherever it already built all three rooms), then the same three-room orders on the extended search, then the partial packings (grid, then extended)
    const tries = M.k.puz ? (FK.place ? [...T3.map(o => [o, 0]), ...T3.map(o => [o, 1]), ...T2p.map(o => [o, 0]), ...T2p.map(o => [o, 1])] : [...T3, ...T2p].map(o => [o, 0])) : [[[['rest', 0.4]], 0]];
    let Lt = [];
    for (const [order, ext] of tries) {
      Lt = []; let okAll = true; EXT = !!ext;
      for (const [kind, want] of order) {
        const cs = cands(); let c = null, bs = 1e9;
        for (const q of cs) { const sc = Math.abs(q.k / n - want) + (q.elite ? 0.15 : 0) + (q.mine ? 0.12 : 0) + q.r * 0.05 + (q.len ? q.len * 0.008 : 0); if (sc < bs) { bs = sc; c = q; } }
        if (!c) { okAll = false; break; }
        const sx = c.sx != null ? c.sx : OX + c.cx * SS, sy = c.sy != null ? c.sy : OY + c.cy * SS, X = xf(sx, sy, c.door.d); const before = new Set(S.cells), nr0 = S.rooms.length;
        try {
          const lt = (kind === 'plates' || kind === 'mural') ? stampPlates(S, X, th, kind, R) : kind === 'hop' ? stampHop(S, X, th) : kind === 'climb' ? stampClimb(S, X, th) : (kind === 'skull' || kind === 'bell' || kind === 'torch' || kind === 'dog' || kind === 'glass' || kind === 'chain') ? stampOrder(S, X, th, R) : kind === 'dial' ? stampDial(S, X, th) : kind === 'run' ? stampRun(S, X, th) : stampRest(S, X, th, kind === 'combo');
          for (const [x, y] of c.door.cells) cellSet(S, x, y, 0, 2.7, 1, 0);
          const mineCells = new Set([...S.cells].filter(i => !before.has(i)));
          for (let q = nr0; q < S.rooms.length; q++) S.rooms[q].bk = kind;
          S.built.push({ kind, slot: [c.cx, c.cy], door: c.door.tgt, dcells: c.door.cells, dd: c.door.d, ext: ext ? 1 : 0, k: c.k, chained: c.mine, cellsHas: i => mineCells.has(i) });
          usedSlots.add(c.cx + ',' + c.cy); Lt.push(...lt);
        } catch (e) { fail('stamp2 ' + kind, e); okAll = false; break; }
      }
      if (okAll) break;
      undo(S); usedSlots.clear(); LEVEL.pickups = LEVEL.pickups.filter(p => !(p.type === 'exkey' || p.type === 'excandle' || p.type === 'exbell'));
      const fresh = newS(st); for (const k of Object.keys(S)) if (!(k in fresh)) delete S[k]; for (const k of Object.keys(fresh)) S[k] = fresh[k]; cnt('repack2');
    }
    for (const b of S.built) delete b.cellsHas;
    const E = ex();
    if (M.k.puz && S.vault && S.keySpot && !E.keys[st] && !E.vault[st]) { LEVEL.pickups.push({ type: 'exkey', x: S.keySpot[0], y: S.keySpot[1] }); S.keyAt = S.keySpot; }
    if (M.k.rpg && !S.tokenPos && S.tokSpot && st <= 6) {   // no token puzzle room fitted: the token waits in the key room
      const tp = st === 3 ? (!E.tokens[st] ? 'excandle' : null) : (!(E.bells && E.bells[st]) ? 'exbell' : null);
      if (tp) { LEVEL.pickups.push({ type: tp, x: S.tokSpot[0], y: S.tokSpot[1] }); S.tokenPos = S.tokSpot; }
    }
    S.lorePos = S.orderLore || S.restLore || null;
    for (const r of S.rooms) { const b = r.box; Lt.push({ x: (b[0] + b[2]) / 2, y: (b[1] + b[3]) / 2, r: 5.2, i: 0.55, c: [0.85, 0.8, 0.95] }); }
    if (FK.mark) { try { Lt.push(...doorLights(S)); } catch (e) { fail('doorLights', e); } }
    addLights(Lt, S);
  }
  // ---- per frame (stages 3-5 only): rising islands, the held moon plate, the order puzzles, Ansel's act beats, resume state
  function solveOrder(S, O, silent) {
    O.solved = true; const st = S.st, E = ex(); E.used['ord' + st] = 1; const [x, y] = O.wall, i = I(x, y);
    const fin = () => { WT[i] = 0; FT[i] = O.ft; CH[i] = 2.4; SOLID[i] = 0; FH[i] = 0; };
    if (silent) fin(); else { animCell(x, y, 2.4, 0, 0.8, fin); try { SFX.ev('secret_wall', 1, ['stone']); SFX.play('stone'); SFX.play('secret', 0.6); } catch (e) { } G.shake += 2; const t = T2.solved[O.kind]; toast(t[0], t[1], '#ffe0a0', 3.2); }
    for (const it of O.items) { const p = mkPickup(it.type, it.x, it.y); p.drop = false; if (it.amt) p.amt = it.amt; G.pickups.push(p); }
    LEVEL.hooks = LEVEL.hooks.map(q => O.hooks.includes(q) ? DUMMY : q); orderHooks(S); row(st, 'order'); cnt('orderSolved');
  }
  function hitOrder(h) {
    const S = L(), O = S && S.order; if (!O || O.solved || h.lit) return;
    const f = O.kind === 'bell' ? [196, 262, 349][h.rank] : [392, 494, 587][h.n]; tone(f, 0.16, O.kind === 'bell' ? 2.2 : 1.0); h.swing = 1;
    if (O.kind === 'torch' || (O.kind === 'chain' && !S30PUZ) ? true : O.kind === 'glass' ? h.col === O.seq[O.got] : h.n === O.seq[O.got]) {
      if (O.kind === 'torch' && O.got === 0) O.tl = 12; h.lit = true; O.got++; sparks(h.x, h.y, h.z, 14, RGB(255, 220, 120)); cnt('orderHit'); if (O.got >= O.hooks.length) setTimeout(() => { try { if (L() === S && !O.solved) solveOrder(S, O); } catch (e) { fail('solve', e); } }, 450); }
    else { for (const q of O.hooks) q.lit = false; O.got = 0; O.errT = 1.2; O.demo = 0; sparks(h.x, h.y, h.z, 16, RGB(255, 60, 60)); G.shake += 1; const t = T2.wrong[O.kind]; if (DBG01) toastNow(t[0], t[1], '#ffb0a0', 2.4); else toast(t[0], t[1], '#ffb0a0', 2.4); try { SFX.play('block', 0.5); } catch (e) { } cnt('orderWrong'); }
  }
  M.hitOrder = hitOrder;
  function tick2(dt) {
    const S = L(); if (!S || S.st < 3 || G.state !== 'play' || G.paused) return;
    const t = G.time || 0, E = ex();
    if (!S.restored2) {   // resume: a solved puzzle stays solved, nothing re-farms
      S.restored2 = true;
      for (const g of S.gates) if (g.wasOpen && (g.perm || g.id === 'run')) { g.state = 'open'; g.latched = true; const i = I(g.x, g.y); SOLID[i] = 0; FH[i] = 0; WT[i] = 0; FT[i] = g.ft; CH[i] = g.ch; }
      if (S.order && S.order.solved) solveOrder(S, S.order, true);
    }
    // rising islands: a forward wave (each one lags the last by 0.55 s)
    const onCell = cellAt(P.x, P.y);
    for (const lid of S.lids) {
      if (!lid.cyc || M.freezeLids) continue;
      const c = lid.cyc, lt = (((t + c.ph) % c.per) + c.per) % c.per; let fh = 0;
      const below = onCell === lid.i && P.z < -0.2;
      if (lt < 1.8) { lid.st = 'up'; lid.t = lt; fh = 0; }
      else if (lt < 2.3) { lid.st = 'warn'; lid.t = (lt - 1.8) * 1.2; fh = -0.03 * Math.sin(t * 60); if (!lid.rattled) { lid.rattled = 1; if (Math.hypot(lid.x + 0.5 - P.x, lid.y + 0.5 - P.y) < 6) try { SFX.play('rattle', 0.3); } catch (e) { } } }
      else if (lt < 3.5) { lid.rattled = 0; lid.st = 'sink'; lid.t = lt - 2.3; fh = -1.2 * Math.min(1, (lt - 2.3) / 0.35); }
      else { lid.st = 'rise'; lid.t = lt - 3.5; fh = below ? -1.2 : -1.2 * (1 - (lt - 3.5) / 0.4); }
      FH[lid.i] = fh;
    }
    // the moon plate: hold still 1.5 s
    for (const pl of S.plates) {
      if (!pl.hold) continue; const g = S.gates.find(q => q.id === pl.gate); const i = I(pl.x, pl.y);
      const on = Math.floor(P.x) === pl.x && Math.floor(P.y) === pl.y && P.z - FH[i] < 0.15, mv = Math.hypot(P.vx || 0, P.vy || 0);
      if (on && g && g.state === 'closed') { if (!pl.down) { pl.down = true; FH[i] = 0; try { SFX.play('block', 0.4); } catch (e) { } } pl.ht = mv < 1.4 ? pl.ht + dt : Math.max(0, pl.ht - dt);
        if (pl.ht >= pl.hold) { openGate(g); g.latched = true; E.used['dial' + S.st] = 1; tone(659, 0.12, 2.0); row(S.st, 'dial'); cnt('dialOpen'); } }
      else { pl.ht = Math.max(0, pl.ht - dt * 2); if (pl.down && !on) { pl.down = false; FH[i] = 0.04; } }
    }
    // order puzzles: the skulls show their order (glow + a sung note), again after every mistake
    const O = S.order;
    if (O && !O.solved) {
      for (const h of O.hooks) if (h.swing > 0) h.swing = Math.max(0, h.swing - dt * 0.7);
      if (O.errT > 0) O.errT -= dt;
      if (O.kind === 'torch' && O.got > 0 && O.got < 3 && O.tl > 0) { O.tl -= dt; if (O.tl <= 0) { for (const q of O.hooks) q.lit = false; O.got = 0; O.errT = 1.2; const t2 = T2.wrong.torch; toast(t2[0], t2[1], '#ffb0a0', 2.4); try { SFX.play('block', 0.4); } catch (e) { } cnt('torchOut'); } }
      const near = Math.hypot(P.x - O.hooks[1].x, P.y - O.hooks[1].y) < 6.5;
      if (O.kind === 'skull' && O.got === 0 && O.errT <= 0 && near) {
        const prev = O.blink; O.demo += dt; const ph = O.demo % 3.65, k = Math.floor(ph / 0.75); O.blink = (k < 3 && ph - k * 0.75 < 0.6) ? O.seq[k] : -1;
        if (O.blink >= 0 && O.blink !== prev) tone([392, 494, 587][O.blink], 0.06, 0.8);
      } else if (S30PUZ && O.kind === 'chain' && O.got === 0 && O.errT <= 0 && near) {   // fndS30 puz: which chain glows first (0.8 s each)
        const prev = O.blink; O.demo += dt; const ph = O.demo % 2.6, k = Math.floor(ph / 0.8); O.blink = (k < 2 && ph - k * 0.8 < 0.65) ? O.seq[k] : -1;
        if (O.blink >= 0 && O.blink !== prev) tone([392, 587][O.blink], 0.06, 0.8);
      } else O.blink = -1;
    }
    // Ansel: stage 3 closes Act I (the candles), stage 4 hands out the bells errand
    const A = S.ansel;
    if (A && A.said && Math.hypot(P.x - A.x, P.y - A.y) < 2.6 && t - A.saidT > 2.8) {
      if (A.st === 3) {
        const nC = Object.keys(E.tokens || {}).length;
        if (nC >= 3 && E.met.act1 !== 'full') { E.met.act1 = 'full'; toast(T2.act1[0], T2.act1[1], '#ffd890', 4.6); tone(392, 0.1, 2.4); try { const s = SV(); s.acts = Math.max(s.acts | 0, 1); if (typeof writeSave === 'function') writeSave(); } catch (e) { } ach('exansel1'); row(3, 'act1'); cnt('act1'); }
        else if (nC > 0 && nC < 3 && !E.met.act1) { E.met.act1 = 'part'; const tt = T2.act1p(nC); toast(tt[0], tt[1], '#ffd890', 3.6); cnt('act1p'); }
      } else if (A.st === 6 && !E.met.act2 && Object.keys(E.bells || {}).length >= 3) { E.met.act2 = 1; toast(T2.act2[0], T2.act2[1], '#ffd890', 4.6); tone(523, 0.1, 2.4); cnt('act2'); }
      else if (A.st === 10 && !E.met.end10) { E.met.end10 = 1; toast(T2.end10[0], T2.end10[1], '#ffd890', 4.6); tone(523, 0.1, 2.4); cnt('end10'); }
      else if (A.st === 4 && !E.met.errand2) { E.met.errand2 = 1; toast(T2.errand2[0], T2.errand2[1], '#ffd890', 4); cnt('errand2'); }
    }
  }
  if (window.M9 && M9.on) M9.on('tick', dt => { try { tick2(dt); } catch (e) { fail('tick2', e); } });
  if (typeof collectSprites === 'function') {
    const _cs2 = collectSprites;
    collectSprites = function (cam) {
      const S0 = _cs2.apply(this, arguments);
      try {
        const S = L(); if (!S || S.st < 3 || (G.state !== 'play' && G.state !== 'pick')) return S0;
        const t = G.t || 0, gl = (x, y, z, w, h, al, c) => S0.push({ tex: 'glow_w', x, y, z, w, h, add: true, alpha: al, lit: false, tint: [c[0], c[1], c[2], 1] });
        const O = S.order;
        if (O && !O.solved) for (const h of O.hooks) {
          const hot = h.lit || O.blink === h.n, c = h.lit ? [255, 215, 110] : O.blink === h.n ? [180, 255, 190] : O.kind === 'bell' ? [255, 200, 120] : [90, 255, 140];
          if (O.kind === 'torch') { const fl = 0.8 + 0.2 * Math.sin(t * 11 + h.n); S0.push({ tex: 'p_excandle', x: h.x, y: h.y, z: h.z - 0.4, w: 0.3, h: 0.54, lit: false, glow: h.lit ? 1 : 0.15 }); gl(h.x, h.y, h.z - 0.25, h.lit ? 1.5 * fl : 0.7, h.lit ? 1.5 * fl : 0.7, h.lit ? 0.8 : 0.2, h.lit ? [255, 170, 60] : [120, 140, 200]); }
          else if (O.kind === 'glass') { const cc = GLASSC[h.col]; S0.push({ tex: 'ex_glass' + h.col, x: h.x, y: h.y, z: h.z - 1.25, w: 0.78, h: 1.34, lit: false, glow: h.lit ? 0.7 : 0.2 }); gl(h.x, h.y, h.z - 0.6, h.lit ? 1.3 : 0.9, h.lit ? 1.7 : 1.2, h.lit ? 0.35 : 0.1 + 0.04 * Math.sin(t * 3 + h.n), cc); }
          else if (O.kind === 'chain') { const sw = Math.sin(t * 1.7 + h.n * 2) * 0.05; S0.push({ tex: 'ex_chain', x: h.x + sw, y: h.y, z: h.z - 1.9, w: 0.5, h: 2.1, lit: false, glow: (h.lit || O.blink === h.n) ? 0.9 : 0.55 }); gl(h.x, h.y, h.z - 1.8, (h.lit || O.blink === h.n) ? 1.2 : 0.9, (h.lit || O.blink === h.n) ? 1.4 : 1.1, (h.lit || O.blink === h.n) ? 0.7 : 0.42 + 0.12 * Math.sin(t * 3 + h.n), [110, 255, 160]); }
          else if (O.kind === 'skull' || O.kind === 'dog') { S0.push({ tex: 'skullgreen', x: h.x, y: h.y, z: h.z - 0.18, w: 0.36, h: 0.36, lit: false, glow: 0.6, tint: h.lit ? [255, 210, 90, 0.6] : null }); gl(h.x, h.y, h.z - 0.2, hot ? 1.3 : 0.8, hot ? 1.3 : 0.8, hot ? 0.75 : 0.3 + 0.1 * Math.sin(t * 4 + h.n), c); }
          else { const sw = Math.sin(t * 9) * 0.08 * h.swing, sz = 0.5 + 0.12 * (2 - h.rank); S0.push({ tex: 'p_bell', x: h.x + sw, y: h.y, z: h.z - sz * 0.8, w: sz * 0.68 * 1.4, h: sz * 1.4 * 0.8, lit: true, glow: hot ? 0.4 : 0.08 }); gl(h.x, h.y, h.z - 0.3, hot ? 1.2 : 0.7, hot ? 1.2 : 0.7, hot ? 0.6 : 0.16, c); }
        }
        if (O && O.kind === 'glass' && O.plaque && !O.solved) {   // wall plaque with baked pips, left to right on screen (camera-facing billboard: texture left = screen left)
          const Q = O.plaque, nm = 'ex_plq' + O.seq.join('');
          S0.push({ tex: Engine.tex[nm] ? nm : 'ex_plaque', x: Q.x, y: Q.y, z: Q.z, w: 1.6, h: 0.72, lit: false, glow: 0.45 });
        }
        if (O && O.kind === 'glass' && O.mosaic && !O.solved) O.mosaic.forEach((m, k) => {   // floor mosaic, left to right; the current colour pulses
          const cc = GLASSC[O.seq[k]], cur = k === O.got, past = k < O.got; gl(m[0], m[1], 0.04, 0.85, 0.3, past ? 0.3 : 0.7, cc); gl(m[0], m[1], 0.05, cur ? 1.3 : 0.9, 0.3, past ? 0.12 : cur ? 0.55 + 0.25 * Math.sin(t * 4) : 0.25, cc); });
        for (const pl of S.plates) if (pl.hold) { const g = S.gates.find(q => q.id === pl.gate), done = g && g.state === 'open', k = Math.min(1, pl.ht / pl.hold);
          gl(pl.x + 0.5, pl.y + 0.5, FH[I(pl.x, pl.y)] + 0.03, 1.25, 0.32, done ? 0.25 : 0.45 + 0.4 * k + 0.08 * Math.sin(t * 2), [170, 200, 255]); if (!done) gl(pl.x + 0.5, pl.y + 0.5, 1.4, 0.5 + 0.6 * k, 2.6, 0.12 + 0.25 * k, [190, 215, 255]); }
        if (S.st === 3) for (const i of S.pits) { const x = i % MW + 0.5, y = ((i / MW) | 0) + 0.5; if (Math.abs(x - P.x) + Math.abs(y - P.y) < 9) gl(x, y, -0.35, 1.1, 0.9, 0.2 + 0.05 * Math.sin(t * 2 + x), [255, 40, 50]); }
      } catch (e) { fail('sprites2', e); }
      return S0;
    }; copy(_cs2, collectSprites);
  }
  if (window.M8DRAW) M8DRAW.push(function (ctx) {
    try {
      if (G.state !== 'play' || G.paused || !RUN.on || RUN.hub) return false; const S = L(); if (!S || S.st < 3) return false; let drew = false;
      for (const pl of S.plates) if (pl.hold && pl.ht > 0.02) { const g = S.gates.find(q => q.id === pl.gate); if (g && g.state === 'closed') { panel(ctx, 'MOON DIAL', 'Hold still in the moonlight', '#c0d8ff', pl.ht / pl.hold * 0.8); drew = true; } }
      const O = S.order; if (O && !O.solved && O.got > 0 && O.hooks.some(h => Math.hypot(h.x - P.x, h.y - P.y) < 7)) { text(ctx, (O.kind === 'bell' ? 'BELLS  ' : O.kind === 'torch' ? 'TORCHES  ' : O.kind === 'dog' ? 'DOGS  ' : O.kind === 'glass' ? 'WINDOWS  ' : O.kind === 'chain' ? 'CHAINS  ' : 'NOTES  ') + O.got + ' / ' + O.hooks.length + (O.kind === 'torch' && O.tl > 0 ? '   ' + Math.ceil(O.tl) + 's' : ''), W / 2, H - 92, '#ffe0a0', 'center', 1); drew = true; }
      return drew;
    } catch (e) { fail('hud2', e); return false; }
  });
  (function featPoll2(n) { try { if (window.ACH && ACH.list) { if (!ACH.list.find(a => a.id === 'exansel1')) ACH.list.push({ id: 'exansel1', n: "ANSEL'S LIGHT", d: 'Bring Ansel all three candles.' }); return; } } catch (e) { } if ((n || 0) < 100) setTimeout(() => featPoll2((n || 0) + 1), 200); })();

  // ================================================================ build hook
  function wantSt(st) { return st === 1 || st === 2 || (st >= 3 && st <= 10 && !!M.k['s' + st]); }
  function build() {
    try {
      M.why = [typeof LEVEL, RUN.on, RUN.hub, inFloor(), abyssOn(), stageOf(), LEVEL && LEVEL.kind].join(',');
      if (typeof LEVEL === 'undefined' || !RUN.on || RUN.hub || inFloor() || abyssOn()) return;
      ensureArt();
      const st = stageOf(); if (!wantSt(st)) return;
      ex();
      if (st === 1 && LEVEL.kind !== 'castle') return; if (st >= 2 && LEVEL.kind !== 'crypt') return;
      const th2 = st >= 3 ? TH2[(curTheme() || {}).variant] : null; if (st >= 3 && (!th2 || th2.st !== st)) return;
      const S = newS(st); LEVEL.exp01 = S;
      if (st === 1) buildNave(S); else if (st === 2) buildCatacombs(S); else buildDeep(S, th2);
      // our hooks: keep a censer at hooks[1] (the engine draws the pendulum + latch line for hooks[1])
      LEVEL.hooks = LEVEL.hooks || [];
      for (const h of S.hooks) LEVEL.hooks.push(h);
      if (st >= 3 && S.hooks.length && LEVEL.hooks[1] !== DUMMY) LEVEL.hooks.splice(1, 0, DUMMY);   // no censer on 3-5: hooks[1] (drawn as a censer) stays a dummy
      orderHooks(S);
      if (!LEVEL.props) LEVEL.props = [];
      for (const s of S.spr) if (s.k === 'candelabra') LEVEL.props.push({ type: 'candelabra', x: s.x, y: s.y, z: 0, ex: 1 });
      cnt('build' + st);
    } catch (e) { fail('build', e); }
  }
  const DUMMY = { id: 'exdummy', ex: 1, used: true, x: -99, y: -99, z: -99, range: 0, minZ: 99 };
  function orderHooks(S) {
    const H = LEVEL.hooks; if (!H || P.latch) return; const cen = H.filter(h => h.id === 'censer' && h.ex);
    if (!cen.length) { const k = H.findIndex(h => h.ex && h !== DUMMY); if (k === 1) { LEVEL.hooks = [H[1], H[0], ...H.slice(2)]; } return; }
    let best = cen[0], bd = 1e9; for (const h of cen) { const d = Math.hypot(h.x - P.x, h.y - P.y); if (d < bd) { bd = d; best = h; } }
    if (H[1] === best) return;
    const rest = H.filter(h => h !== best && h !== DUMMY); const first = rest.length ? rest.shift() : DUMMY;
    LEVEL.hooks = [first, best, ...rest];
  }
  if (typeof buildStage === 'function') { const _bs = buildStage; buildStage = function () { const r = _bs.apply(this, arguments); build(); return r; }; copy(_bs, buildStage); }
  // exp03: rogueSpawns' density clones pick any non-solid cell within 1.1 of a spawn, so a spawn beside a stamped room could drop a clone INSIDE it and shift the
  // run's random stream (more foes / different promotions). Show it the pre-stamp grid while it runs: spawns / foes come out exactly as without the rooms.
  if (typeof rogueSpawns === 'function') {
    const _rs = rogueSpawns;
    rogueSpawns = function () {
      let sv = null;
      try { const S = L(); if (S && S.undo && S.undo.size) { sv = []; for (const [i, u] of S.undo) { sv.push([i, SOLID[i], FH[i], CH[i], FT[i], CT[i], WT[i], SKY[i]]); SOLID[i] = u[0]; FH[i] = u[1]; CH[i] = u[2]; FT[i] = u[3]; CT[i] = u[4]; WT[i] = u[5]; SKY[i] = u[6]; } } } catch (e) { sv = null; fail('rspawn', e); }
      try { return _rs.apply(this, arguments); }
      finally { if (sv) for (const v of sv) { const i = v[0]; SOLID[i] = v[1]; FH[i] = v[2]; CH[i] = v[3]; FT[i] = v[4]; CT[i] = v[5]; WT[i] = v[6]; SKY[i] = v[7]; } }
    }; copy(_rs, rogueSpawns);
  }
  // m35 strips any 'censer' hook every 250 ms; ours are the puzzle latches the owner asked back (we strip the old one ourselves)
  try { if (window.M35 && M35.k) M35.k.latch = true; } catch (e) { }

  // ---------------------------------------------------------------- latch + skull
  if (typeof triggerHook === 'function') {
    const _th = triggerHook;
    triggerHook = function (h) {
      try {
        if (h && h.ex && h.id === 'censer' && h.lands) { let b = h.lands[0], bd = -1; for (const l of h.lands) { const d = Math.hypot(l.x - P.x, l.y - P.y); if (d > bd) { bd = d; b = l; } } h.land = b; cnt('latch'); try { const S = L(); if (S && S.lids.some(l => l.x === Math.floor(b.x) && l.y === Math.floor(b.y))) S.lidGrace = (G.time || 0) + 1.85; } catch (e) { } }
        if (h && h.id === 'exskull') { openSkull(h); return; }
        if (h && h.id === 'exorder') { hitOrder(h); return; }
      } catch (e) { fail('hook', e); }
      return _th.apply(this, arguments);
    }; copy(_th, triggerHook);
  }
  function openSkull(h) {
    const S = L(); if (!S || h.used) return; h.used = true; const [x, y] = h.wall;
    try { SFX.play('latch'); SFX.ev('secret_wall', 1, ['stone']); SFX.play('stone'); } catch (e) { }
    sparks(h.x, h.y, h.z, 24, RGB(120, 255, 150)); G.shake += 3;
    animCell(x, y, 2.4, 0, 0.8, () => { const i = I(x, y); WT[i] = 0; FT[i] = 6; CH[i] = 2.4; });
    if (S.niche) { const p = mkPickup(S.niche.type, S.niche.x, S.niche.y); p.drop = false; G.pickups.push(p); }
    toast(T.skullopen[0], T.skullopen[1], '#a0ffb0', 3); cnt('skull');
    LEVEL.hooks = LEVEL.hooks.map(q => q === h ? DUMMY : q); orderHooks(S);
  }

  if (typeof newRun === 'function') { const _nr = newRun; newRun = function () { try { delete RUN.exp; } catch (e) { } return _nr.apply(this, arguments); }; copy(_nr, newRun); }
  if (typeof toast === 'function') { const _tf = toast; toast = function (t1) { try { if (t1 === 'The blood sea spits you back out.') { const S = L(); if (S && S.st >= 2 && S.zones.some(z => z.pit && inBox(z.box, P.x, P.y))) { const f = (S.st >= 3 && T2.fall[S.st]) || T.fall; arguments[0] = f[0]; arguments[1] = f[1]; } } } catch (e) { } return _tf.apply(this, arguments); }; copy(_tf, toast); }
  // dbg01: toast-queue helpers (?dbg01=0 off)
  const ROOMTIPS = new Set();
  function toastBusy() {
    try {
      const q = window.M18 && M18.uiState && M18.uiState.toastQ;
      if (G.toasts && G.toasts.length) return true;
      if (q && q.length) return true;
      if (window.TIPS && TIPS.cur) return true;
      if (G.bigText && G.bigText.t < (G.bigText.dur || 3) - 0.15) return true;
      if (window.M15 && M15.card && M15.card()) return true;
    } catch (e) { }
    return false;
  }
  function toastNow(t1, t2, col, dur) {   // show now: drop queued room tips, park other visible toasts back into the queue (they return after)
    try {
      const q = window.M18 && M18.uiState && M18.uiState.toastQ;
      if (q) for (let i = q.length - 1; i >= 0; i--) if (ROOMTIPS.has(q[i][0])) q.splice(i, 1);
      if (q && G.toasts && G.toasts.length) { for (const o of G.toasts) if (!ROOMTIPS.has(o.t1)) q.push([o.t1, o.t2, o.col, Math.max(1.2, (o.dur || 3) - (o.t || 0)), M18.uiState.tnow ? M18.uiState.tnow() : (G.time || 0)]); G.toasts.length = 0; }
      G.toasts.push({ t1, t2, col, t: 0, dur }); cnt('toastNow'); return;
    } catch (e) { fail('toastNow', e); }
    toast(t1, t2, col, dur);
  }
  // ---------------------------------------------------------------- per frame
  let lastSt = -1;
  const inBox = (b, x, y) => x >= b[0] && x < b[2] && y >= b[1] && y < b[3];
  function tick(dt) {
    const S = L();
    // pacts end at the boss gate (and never cross a stage)
    try {
      const E = RUN.exp;
      if (E && E.pact) {
        const g = LEVEL.doors && LEVEL.doors.gate;
        if (E.pact.st !== stageOf() || (g && g.state === 'sealed')) { const was = E.pact.st === stageOf(); E.pact = null; if (was) toast(T.pactend[0], T.pactend[1], '#d0b0ff', 2.6); cnt('pactEnd'); }
      }
    } catch (e) { fail('pact', e); }
    try { if (stageOf() === 1 && LEVEL.hooks && LEVEL.hooks.some(h => h && h.id === 'censer' && !h.ex)) { LEVEL.hooks = LEVEL.hooks.filter(h => !(h && h.id === 'censer' && !h.ex)); if (P.latch && !(LEVEL.hooks[1] && LEVEL.hooks[1].ex)) P.latch = null; cnt('stripCenser'); } } catch (e) { }
    if (!S || G.state !== 'play' || G.paused) return;
    const t = G.time || 0;
    orderHooks(S);
    // the stage lore page waits in our room (vault / Ossuary niche)
    if (!S.loreDone && S.lorePos && window.M9 && M9.lorePk && !M9.lorePk.taken && M9.lorePk.lore === 's' + S.st && G.pickups.includes(M9.lorePk)) {
      const pk = M9.lorePk; pk.x = S.lorePos[0]; pk.y = S.lorePos[1]; pk.z = floorAt(pk.x, pk.y); pk.vz = 0; pk.drop = false; S.loreDone = true; cnt('loreMoved');
    }
    // tips (one-time toasts, like level signs)
    for (const tp of S.tips) if (!tp.shown && (!tp.need || tp.need()) && Math.hypot(P.x - tp.x, P.y - tp.y) < tp.r) {
      if (DBG01 && toastBusy()) continue;   // dbg01 (Pixel QA B1): wait until the toast slot + m18ui queue are free, so the tip shows in THIS room; not marked shown until it fires
      tp.shown = true; toast(tp.t[0], tp.t[1], '#ffe9a0', 4.5); if (DBG01) ROOMTIPS.add(tp.t[0]); cnt('tipShown'); }
    // breathers: RESPITE once; foes never wander in
    for (const zn of S.zones) {
      if (zn.breather && !zn.told && inBox(zn.box, P.x, P.y)) { zn.told = true; if (M.k.rpg || M.k.puz) toast(T.respite[0], T.respite[1], '#a0e0ff', 2.6); cnt('respite'); }
    }
    for (const e of G.enemies) {
      if (!e.alive || (e.d && e.d.boss)) continue;
      const i = cellAt(e.x, e.y); const inside = i >= 0 && S.cells.has(i);
      if (inside && e.exPrev) { e.x = e.exPrev[0]; e.y = e.exPrev[1]; } else if (!inside) e.exPrev = [e.x, e.y];
    }
    // plates + timed gates
    for (const pl of S.plates) {
      if (pl.hold || pl.multi) continue;   // fndR: the multi-stone rooms run in fpTick
      const on = Math.floor(P.x) === pl.x && Math.floor(P.y) === pl.y && P.z - FH[I(pl.x, pl.y)] < 0.15;
      const g = S.gates.find(q => q.id === pl.gate);
      if (on && !pl.down) { pl.down = true; FH[I(pl.x, pl.y)] = 0; try { SFX.play('block', 0.5); } catch (e) { } if (g && g.state === 'closed') openGate(g); else if (g && g.state === 'open') g.t = 0; }
      if (!on && pl.down) { pl.down = false; FH[I(pl.x, pl.y)] = 0.04; }
    }
    if (S.fpz) fpTick(S, dt);
    for (const g of S.gates) {
      if (g.state !== 'open') continue;
      if (inBox(g.inside, P.x, P.y)) { if (!g.latched) { g.latched = true; cnt('gateLatched'); if (g.id === 'run') { const E2 = ex(); if (!E2.used['run' + S.st]) { E2.used['run' + S.st] = 1; if (S.runGift) { const p = mkPickup('shards', S.runGift[0], S.runGift[1]); p.drop = false; p.amt = (S30PUZ && S.st >= 7) ? 8 : 6; G.pickups.push(p); } row(S.st, 'run'); cnt('runDone'); tone(659, 0.12, 1.6); } } } continue; }
      if (g.latched) continue;
      const prev = g.t; g.t += dt; if (Math.floor(prev) !== Math.floor(g.t) && g.t < g.dur) { try { SFX.play('glint', 0.25 + 0.1 * Math.floor(g.t)); } catch (e) { } }
      const inCell = Math.floor(P.x) === g.x && Math.floor(P.y) === g.y;
      if (g.t >= g.dur && !inCell) closeGate(g);
    }
    // vault door: opens if you carry this stage's key
    const V = S.vault;
    if (V && !V.open) {
      const d = Math.hypot(P.x - V.x - 0.5, P.y - V.y - 0.5);
      if (d < 1.25) {
        if (RUN.exp.keys[S.st]) openVault(S, V);
        else if (!V.told) { V.told = true; toast(T.locked[0], T.locked[1], '#c8b0c0', 3); try { SFX.play('block', 0.4); } catch (e) { } }
      } else if (d > 2.5) V.told = false;
    }
    // sinking lids
    const onCell = cellAt(P.x, P.y);
    for (const lid of S.lids) {
      if (M.freezeLids) break; if (lid.cyc) continue;
      const standing = onCell === lid.i && P.z - FH[lid.i] < 0.12;
      if (lid.st === 'up' && standing && !(S.lidGrace && t < S.lidGrace)) { lid.st = 'warn'; lid.t = 0; try { SFX.play('rattle', 0.45); } catch (e) { } }
      if (lid.st === 'warn') { lid.t += dt; FH[lid.i] = -0.03 * Math.sin(lid.t * 60) * (lid.t / 0.6); if (lid.t >= 0.6) { lid.st = 'sink'; lid.t = 0; try { SFX.play('stone', 0.5); } catch (e) { } dust(lid.x + 0.5, lid.y + 0.5, 0, 6); } }
      else if (lid.st === 'sink') { lid.t += dt; FH[lid.i] = -1.2 * Math.min(1, lid.t / 0.35); if (lid.t >= 4.0) { lid.st = 'rise'; lid.t = 0; } }
      else if (lid.st === 'rise') { lid.t += dt; const onTop = standing || (Math.floor(P.x) === lid.x && Math.floor(P.y) === lid.y); if (onTop && P.z < -0.2) { lid.t = 0; continue; } FH[lid.i] = -1.2 * (1 - Math.min(1, lid.t / 0.5)); if (lid.t >= 0.5) { lid.st = 'up'; FH[lid.i] = 0; } }
    }
    // falls in our pit rooms: respawn at the room's entry ledge, never on a lid / never stranded past a gap
    for (const zn of S.zones) {
      if (!zn.pit) continue;
      if (P.lastSafe && (inBox(zn.box, P.x, P.y) || (onCell >= 0 && S.pits.includes(onCell)))) { P.lastSafe.x = zn.back[0]; P.lastSafe.y = zn.back[1]; if ('z' in P.lastSafe) P.lastSafe.z = floorAt(zn.back[0], zn.back[1]); }
    }
    // the shrine: stand in front of it for 0.8 s
    const SH = S.shrine;
    if (SH && !SH.used) {
      const d = Math.hypot(P.x - SH.x, P.y - SH.y), mv = Math.hypot(P.vx || 0, P.vy || 0);
      if (SH.cool > 0) { if (d > 1.6) SH.cool = 0; }
      else if (d < 1.05 && P.onGround !== false) { SH.hold = mv < 1.4 ? SH.hold + dt : Math.max(0, SH.hold - dt * 2); if (SH.hold >= 0.8) { SH.hold = 0; SH.cool = 1; openPick('shrine', shrineCards()); cnt('shrineOpen'); } }
      else SH.hold = Math.max(0, SH.hold - dt * 3);
      if (RUN.exp.shrine[S.st]) SH.used = true;
    }
    // Ansel: lines on approach, the errand on the first meeting, a quip later
    const A = S.ansel;
    if (A) {
      const d = Math.hypot(P.x - A.x, P.y - A.y);
      if (!A.said && d < 2.6) { A.said = true; A.saidT = t; toast(A.lines[0], A.lines[1], '#b8e8ff', 5); try { SFX.play('ghost', 0.35); } catch (e) { } const E = ex(); if (A.first && !E.met.errand) { E.met.errand = 1; setTimeout(() => { try { toast(T.errand[0], T.errand[1], '#ffd890', 4); } catch (e) { } }, 2600); } cnt('ansel'); }
      if (A.said && !A.quipped && d < 2.6 && t - A.saidT > 9) { A.quipped = true; const q = A.quips[(RUN.seed >>> 0) % A.quips.length]; toast('ANSEL', q, '#b8e8ff', 3.6); }
    }
  }
  function openGate(g) { g.state = 'open'; g.t = 0; animCell(g.x, g.y, g.ch, 0, 0.45, g.perm ? () => { const i = I(g.x, g.y); WT[i] = 0; FT[i] = g.ft; CH[i] = g.ch; } : undefined); try { SFX.ev('door', 1, ['stone']); SFX.play('stone'); } catch (e) { } const m = g.msg || T.gateopen; toast(m[0], m[1], '#a0ffd0', 2.6); cnt('gateOpen'); }
  function closeGate(g) { g.state = 'closed'; const i = I(g.x, g.y); animCell(g.x, g.y, 0, g.ch, 0.4, () => { SOLID[i] = 1; FH[i] = 99; }); try { SFX.play('stone'); } catch (e) { } toast(T.gateshut[0], T.gateshut[1], '#c8b0c0', 2.4); cnt('gateShut'); }
  function openVault(S, V) {
    V.open = true; const E = ex(); E.vault[S.st] = 1; delete E.keys[S.st]; const i = I(V.x, V.y);
    animCell(V.x, V.y, V.ch, 0, 0.9, () => { WT[i] = 0; FT[i] = V.ft; CH[i] = V.ch; });
    try { SFX.ev('door', 1, ['stone']); SFX.play('stone'); SFX.play('secret', 0.7); } catch (e) { }
    G.shake += 3; toast(T.vault[0], T.vault[1], '#d8b0ff', 3.4);
    for (const c of V.contents) { const p = mkPickup(c.type, c.x, c.y); p.drop = false; p.amt = c.amt; G.pickups.push(p); }
    ach('exlocksmith'); row(S.st, 'vault'); try { const s = SV(); s.vaults['s' + S.st] = (s.vaults['s' + S.st] | 0) + 1; } catch (e) { }
    cnt('vault');
  }
  if (window.M9 && M9.on) M9.on('tick', dt => { try { tick(dt); } catch (e) { fail('tick', e); } });
  // the saved vault state on a rebuilt stage (Save & Quit / resume): door already open, nothing to re-farm
  function restoreOpen() { const S = L(); if (!S || S.restored) return; S.restored = true; const V = S.vault; if (V && V.open) { const i = I(V.x, V.y); SOLID[i] = 0; FH[i] = 0; WT[i] = 0; FT[i] = V.ft; CH[i] = V.ch; } }
  if (window.M9 && M9.on) M9.on('tick', () => { try { restoreOpen(); } catch (e) { } });

  // ---------------------------------------------------------------- sprites
  if (typeof collectSprites === 'function') {
    const _cs = collectSprites;
    collectSprites = function (cam) {
      const S0 = _cs.apply(this, arguments);
      try {
        const S = L(); if (!S || G.state !== 'play' && G.state !== 'pick') return S0; ensureArt();
        const t = G.t || 0, gl = (x, y, z, w, h, al, c) => S0.push({ tex: 'glow_w', x, y, z, w, h, add: true, alpha: al, lit: false, tint: [c[0], c[1], c[2], 1] });
        const rx = -Math.sin(cam.ang), ry = Math.cos(cam.ang);
        if (S.shrine && Engine.tex.m20_oath) { const O = S.shrine, z0 = floorAt(O.x, O.y), c = O.used ? [120, 110, 120] : [255, 190, 110]; S0.push({ tex: 'm20_oath', x: O.x, y: O.y, z: z0, w: 0.8, h: 1.34, lit: true, glow: O.used ? 0 : 0.12 }); gl(O.x, O.y, z0 + 1.3, 0.55 + 0.06 * Math.sin(t * 9), 0.75 + 0.1 * Math.sin(t * 7), O.used ? 0.15 : 0.5, c); if (!O.used) gl(O.x, O.y, z0 + 0.05, 1.1, 0.3, 0.25 + 0.2 * Math.min(1, O.hold / 0.8), c); }
        if (S.ansel && Engine.tex.s_m20_ansel) { const A = S.ansel, tx = Engine.tex.s_m20_ansel, h = 1.2, w = h * tx.w / tx.h, z0 = floorAt(A.x, A.y) + 0.04 * Math.sin(t * 1.6 + A.x); gl(A.x, A.y, z0 + h * 0.1, w * 1.5, h * 1.15, 0.2, [150, 210, 255]); S0.push({ tex: 's_m20_ansel', x: A.x, y: A.y, z: z0, w, h, alpha: 0.9, glow: 0.12, rim: 0.4, npc: 1 }); }
        for (const lid of S.lids) {   // lids read as stone slabs over the pit: a warm rim, red while they shake
          const z = FH[lid.i], cx = lid.x + 0.5, cy = lid.y + 0.5, warn = lid.st === 'warn', down = lid.st === 'sink' && lid.t > 0.3;
          if (down) continue; const c = warn ? [255, 70, 50] : [255, 190, 100], a = warn ? 0.6 + 0.3 * Math.sin(t * 40) : 0.32 + 0.06 * Math.sin(t * 2 + lid.x);
          gl(cx, cy, z + 0.02, 1.15, 0.16, a, c); gl(cx, cy, z + 0.05, 0.6, 0.3, a * 0.5, c);
        }
        if (S.st === 1) for (const i of S.pits) { const x = i % MW + 0.5, y = ((i / MW) | 0) + 0.5; gl(x, y, -0.35, 1.1, 0.9, 0.22 + 0.05 * Math.sin(t * 2 + x), [255, 40, 50]); }
        if (S.fpz && S.fpz.mural && S.fpz.g.state !== 'open') for (const m of S.fpz.mural) { gl(m.x, m.y, m.z, 0.42, 0.42, 0.75 + 0.15 * Math.sin(t * 3), m.c); gl(m.x, m.y, m.z, 0.8, 0.8, 0.22, m.c); }   // fndR mural: the colour order above the gate
        for (const pl of S.plates) { if (pl.multi) { const c = pl.lit ? [120, 255, 170] : (pl.col || [255, 200, 90]), a = pl.lit ? 0.75 : 0.45 + 0.15 * Math.sin(t * 3 + pl.n); gl(pl.x + 0.5, pl.y + 0.5, FH[I(pl.x, pl.y)] + 0.03, 1.05, 0.3, a, c); gl(pl.x + 0.5, pl.y + 0.5, 0.25, 0.5, 0.5, a * 0.5, c); continue; }
          const g = S.gates.find(q => q.id === pl.gate); const live = g && g.state === 'open' && !g.latched; gl(pl.x + 0.5, pl.y + 0.5, FH[I(pl.x, pl.y)] + 0.03, 1.05, 0.3, live ? 0.6 + 0.25 * Math.sin(t * 10) : 0.4 + 0.12 * Math.sin(t * 3), live ? [120, 255, 170] : [255, 200, 90]); gl(pl.x + 0.5, pl.y + 0.5, 0.25, 0.5, 0.5, live ? 0.3 : 0.18 + 0.08 * Math.sin(t * 3), live ? [120, 255, 170] : [255, 220, 120]); }
        for (const h of LEVEL.hooks) if (h.id === 'exskull' && !h.used) { S0.push({ tex: 'skullgreen', x: h.x, y: h.y, z: h.z - 0.18, w: 0.36, h: 0.36, lit: false, glow: 0.6 }); gl(h.x, h.y, h.z - 0.2, 0.8, 0.8, 0.35 + 0.15 * Math.sin(t * 4), [90, 255, 140]); }
        // more than one censer in a stage: the engine draws hooks[1]; we draw the others the same way
        for (const h of LEVEL.hooks) if (h.ex && h.id === 'censer') { const d = Math.hypot(h.x - P.x, h.y - P.y); if (d < h.range + 4) { const k = Math.max(0, Math.min(1, (h.range + 4 - d) / 3)); gl(h.x, h.y, h.z - 0.55, 1.3, 1.3, (0.16 + 0.1 * Math.sin(t * 4)) * k, [255, 200, 90]); gl(h.x, h.y, h.z + 0.02, 0.35, 0.35, 0.5 * k, [255, 230, 150]); } }
        for (let k = 2; k < LEVEL.hooks.length; k++) { const h = LEVEL.hooks[k]; if (h.id !== 'censer' || !h.ex) continue; const sw = Math.sin(t * 0.9 + h.x) * 0.04; S0.push({ tex: 'censer', x: h.x + sw, y: h.y, z: h.z - 0.75, w: 0.3, h: 0.95, glow: 0.1 }); }
        if (S.vault && !S.vault.open && RUN.exp.keys[S.st]) { const V = S.vault; gl(V.x + 0.5, V.y + 0.5, 1.0, 1.2, 1.6, 0.18 + 0.08 * Math.sin(t * 4), [200, 210, 255]); }
      } catch (e) { fail('sprites', e); }
      return S0;
    }; copy(_cs, collectSprites);
  }

  // ---------------------------------------------------------------- HUD: pact, key, shrine prompt, gate timer
  if (window.M8DRAW) M8DRAW.push(function (ctx) {
    try {
      if (G.state !== 'play' || G.paused || !RUN.on || RUN.hub) return false;
      let drew = false; const E = RUN.exp; const S = L();
      const pk = pact(); if (pk) { text(ctx, pk === 'blood' ? 'BLOOD PACT  +12% DMG' : 'CURSE PACT  FOES +25%', W - 6, 80, pk === 'blood' ? '#ff8080' : '#c890ff', 'right', 0.75); drew = true; }
      if (E && E.keys && E.keys[stageOf()]) { text(ctx, 'IRON KEY', W - 6, 90, '#c8d4ec', 'right', 0.75); drew = true; }
      if (S && S.shrine && !S.shrine.used && S.shrine.cool <= 0) { const d = Math.hypot(P.x - S.shrine.x, P.y - S.shrine.y); if (d < 2.2) { panel(ctx, 'WAYSIDE SHRINE', 'Stand here a moment to pray', '#ffd090', S.shrine.hold); drew = true; } }
      if (S && !P.latch) {   // whip-swing spot cue: what to press, right under the crosshair
        let near = null, nd = 1e9; for (const h of LEVEL.hooks) if (h.ex && (h.id === 'censer' || (h.id === 'exskull' && !h.used) || (h.id === 'exorder' && !h.used && !h.lit))) { const d = Math.hypot(h.x - P.x, h.y - P.y); if (d < h.range && d < nd && Math.cos(Math.atan2(h.y - P.y, h.x - P.x) - P.ang) > 0.55 && losCells(P.x, P.y, h.x, h.y) && !S.rooms.some(r => r.kind === 'vault' && inBox(r.box, P.x, P.y))) { nd = d; near = h; } }
        if (near) {
          const aim = typeof hookInAim === 'function' ? hookInAim() : null, sw = near.id === 'censer';
          // aimed: the engine already prints RMB: WHIP / TAB: SWAP TO WHIP under the bracket. Not aimed: tell them it's a swing spot.
          const msg = aim ? null : sw ? 'WHIP SWING POINT  -  AIM AT THE CENSER' : near.id === 'exorder' ? (near.kind === 'bell' ? 'AN OLD BELL  -  RING IT WITH THE WHIP' : near.kind === 'torch' ? 'A COLD TORCH  -  LIGHT IT WITH THE WHIP' : near.kind === 'dog' ? 'A DOG SKULL  -  WHIP LEFT TO RIGHT' : near.kind === 'glass' ? (DBG01 ? "A STAINED-GLASS WINDOW  -  WHIP IN THE PLAQUE'S ORDER" : 'A STAINED-GLASS WINDOW  -  MATCH THE WALL PLAQUE') : near.kind === 'chain' ? 'A SOUL CHAIN  -  WHIP BOTH CHAINS' : (DBG01 ? 'SINGING SKULLS  -  WHIP THEM IN ORDER' : 'A SINGING SKULL  -  WHIP THEM IN ORDER')) : 'A WEEPING SKULL  -  CRACK IT WITH THE WHIP', col = '#ffe080';
          if (msg && !(FEK.lbl && performance.now() - feBanAt < 200)) { text(ctx, msg, W / 2, H / 2 + 44, col, 'center', 0.7); drew = true; }
        }
      }
      if (S) for (const g of S.gates) if (g.state === 'open' && !g.latched) { const s = Math.max(0, Math.ceil(g.dur - g.t)); text(ctx, (g.label || 'VESTRY GATE') + '  ' + s, W / 2, H - 92, s <= 2 ? '#ff9080' : '#a0ffd0', 'center', 1); drew = true; }
      return drew;
    } catch (e) { fail('hud', e); return false; }
  });
  function panel(ctx, t1, t2, col, hold) {
    if (window.M21X && M21X.textfix && M21X.panelFit) return M21X.panelFit(ctx, t1, t2, col, hold);
    const y = H - 78; ctx.save(); ctx.fillStyle = 'rgba(6,1,12,0.92)'; ctx.fillRect(W / 2 - 168, y - 6, 336, 36); ctx.strokeStyle = 'rgba(200,160,70,0.7)'; ctx.strokeRect(W / 2 - 167.5, y - 5.5, 335, 35); ctx.restore();
    text(ctx, t1, W / 2, y, col, 'center', 1); text(ctx, t2, W / 2, y + 13, '#f2eadc', 'center', 0.8);
    if (hold > 0.02) { const k = Math.min(1, hold / 0.8); ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(W / 2, H / 2, 9, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); ctx.stroke(); ctx.restore(); }
  }

  // ---------------------------------------------------------------- feats
  (function featPoll(n) { try { if (window.ACH && ACH.list) { if (!ACH.list.find(a => a.id === 'exlocksmith')) ACH.list.push({ id: 'exlocksmith', n: 'LOCKSMITH', d: 'Open a vault with an Iron Key.' }); return; } } catch (e) { } if ((n || 0) < 100) setTimeout(() => featPoll((n || 0) + 1), 200); })();

  // ---------------------------------------------------------------- story swap (?exp01story=0 keeps the old text)
  if (M.k.story) {
    const apply = () => {
      try {
        if (!window.M9 || !M9.SCENES) return false;
        for (const k of ['intro', 'ending', 'm13alt']) { const sc = M9.SCENES[k]; if (!sc) continue; if (!sc._ex) { sc._ex = sc.map(p => p.lines.slice()); } sc.forEach((p, i) => { if (STORY[k][i]) p.lines = STORY[k][i].slice(); }); }
        if (M9.LINES) for (const k of Object.keys(STORY.lines)) M9.LINES[k] = STORY.lines[k].slice();
        if (typeof BOSSREG !== 'undefined') for (const k of Object.keys(STORY.gate)) if (BOSSREG[k]) BOSSREG[k].gate = STORY.gate[k];
        return !!M9.SCENES.m13alt || Date.now() - t0 > 8000;
      } catch (e) { fail('story', e); return true; }
    };
    const t0 = Date.now(); (function p() { if (!apply()) setTimeout(p, 250); })();
    let introN = 0;
    if (typeof toast === 'function') { const _to = toast; toast = function (t1, t2) {
      try {
        if (typeof t2 === 'string' && STORY.remap[t2]) arguments[1] = STORY.remap[t2];
        if (introN > 0) { introN = 0; const n = stageOf(), cfg = RUN.cfg || {}; if (!RUN.hub && !abyssOn() && !cfg.endless && STORY.toast[n]) { arguments[1] = STORY.toast[n]; cnt('introToast'); } }
      } catch (e) { }
      return _to.apply(this, arguments); }; copy(_to, toast); }
    const hookIntro = () => {
      if (typeof stageIntro !== 'function') return false;
      const _si = stageIntro;
      stageIntro = function () {
        introN = 1; let r; try { r = _si.apply(this, arguments); } finally { introN = 0; }
        try {
          const n = stageOf(), cfg = RUN.cfg || {};
          const lo = abyssOn() || cfg.endless ? STORY.lore.abyss : STORY.lore[n];
          if (lo && window.M31 && M31.LO && M31.LO.s) M31.LO.s = lo;
        } catch (e) { fail('intro', e); }
        return r;
      }; copy(_si, stageIntro); return true;
    };
    setTimeout(() => { if (!hookIntro()) setTimeout(hookIntro, 1000); }, 0);
  }
  // debug launches (?stage=N) can start the run while later scripts are still loading: rebuild once so the stage has the rooms
  (function late(n) {
    try {
      if (typeof G !== 'undefined' && RUN.on && G.state === 'play' && typeof LEVEL !== 'undefined' && !LEVEL.exp01 && wantSt(stageOf()) && !RUN.hub && window.DEBUGRUN && (G.time || 0) < 5) {
        const hp = P.hp, mh = P.maxhp; newGame(); P.maxhp = mh; P.hp = hp; try { if (window.M9 && M9.emit) M9.emit('stage'); } catch (e) { } cnt('lateBuild'); return;
      }
    } catch (e) { fail('late', e); }
    if ((n || 0) < 40) setTimeout(() => late((n || 0) + 1), 150);
  })();
  // ---------------------------------------------------------------- reachability / softlock checker (tests + build guard)
  // A cell graph using the real physics budget: step/jump up <= 0.66 (apex), straight jumps over 1-2 lower cells
  // (run 5.7 t/s * 0.68 s air = 3.9 t), latch swings from any cell that can aim the censer, key -> vault gate,
  // skull -> false wall. Pits in our rooms respawn you at the room's entry ledge.
  M.reach = function () {
    const S = L(); if (!S) return { none: 1 };
    const N = MW * MH, open = i => !SOLID[i], pitI = i => FH[i] < -0.9, stand = i => open(i) && !pitI(i);
    const lidSet = new Set(S.lids.map(l => l.i)); const hs = i => lidSet.has(i) ? 0 : FH[i];
    const gateI = S.vault ? I(S.vault.x, S.vault.y) : -1, skull = LEVEL.hooks.find(h => h.id === 'exskull'), wallI = skull && skull.wall ? I(skull.wall[0], skull.wall[1]) : -1;
    const ordI = S.order ? I(S.order.wall[0], S.order.wall[1]) : -1; let ordOpen = !!(S.order && S.order.solved);
    const backOf = i => { const z = S.zones.find(zn => zn.pit && inBox(zn.box, i % MW + 0.5, ((i / MW) | 0) + 0.5)); return z ? cellAt(z.back[0], z.back[1]) : -1; };
    function nbrs(i, haveKey, wallOpen) {
      const out = [], x = i % MW, y = (i / MW) | 0, h = hs(i);
      const pass = j => (open(j) || (j === gateI && haveKey) || (j === wallI && wallOpen) || (j === ordI && ordOpen) || S.gates.some(g => I(g.x, g.y) === j));
      const hj = j => (j === gateI || j === wallI || j === ordI || S.gates.some(g => I(g.x, g.y) === j)) ? 0 : hs(j);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const j = I(x + dx, y + dy); if (!inb(x + dx, y + dy)) continue;
        if (pass(j)) { if (pitI(j) && j !== gateI && j !== wallI && !lidSet.has(j)) { const b = backOf(j); if (b >= 0) out.push(b); } else if (hj(j) - h <= 0.62) out.push(j); }
        for (let g = 1; g <= 2; g++) {   // jump over g cells
          const k = I(x + dx * (g + 1), y + dy * (g + 1)); if (!inb(x + dx * (g + 1), y + dy * (g + 1))) break;
          let ok = true; for (let q = 1; q <= g; q++) { const m = I(x + dx * q, y + dy * q); if (!open(m) || FH[m] > h + 0.3) ok = false; }
          if (!ok) break; if (pass(k) && !(pitI(k) && !lidSet.has(k)) && hj(k) - h <= (g === 1 ? 0.55 : 0.3)) out.push(k);
        }
      }
      for (const hk of LEVEL.hooks) {
        if (hk.id !== 'censer' || !hk.ex || !hk.lands) continue;
        const cx = x + 0.5, cy = y + 0.5, hd = Math.hypot(hk.x - cx, hk.y - cy), dz = hk.z - (h + 0.62);
        if (Math.hypot(hd, dz) > hk.range || Math.atan2(dz, hd) > 0.84 || !losCells(cx, cy, hk.x, hk.y)) continue;
        let b = hk.lands[0], bd = -1; for (const l of hk.lands) { const d = Math.hypot(l.x - cx, l.y - cy); if (d > bd) { bd = d; b = l; } }
        out.push(cellAt(b.x, b.y));
      }
      return out;
    }
    function bfs(src, key, wall) { const seen = new Uint8Array(N); const q = [src]; seen[src] = 1; while (q.length) { const i = q.shift(); for (const j of nbrs(i, key, wall)) if (j >= 0 && !seen[j]) { seen[j] = 1; q.push(j); } } return seen; }
    const start = cellAt(LEVEL.start.x, LEVEL.start.y);
    let wallOpen = false, key = false, R = bfs(start, false, false);
    for (let it = 0; it < 3; it++) {
      if (skull && !wallOpen) { const hc = cellAt(skull.x, skull.y); if (R[hc] || [[1,0],[-1,0],[0,1],[0,-1]].some(([dx, dy]) => R[cellAt(skull.x + dx * 0.6, skull.y + dy * 0.6)])) wallOpen = true; }
      if (S.keyAt && !key && R[cellAt(S.keyAt[0], S.keyAt[1])]) key = true;
      if (S.order && !ordOpen && S.order.hooks.every(h => R[cellAt(h.x, h.y)] || [[1,0],[-1,0],[0,1],[0,-1]].some(([dx, dy]) => R[cellAt(h.x + dx * 0.6, h.y + dy * 0.6)]))) ordOpen = true;
      R = bfs(start, key, wallOpen);
    }
    const res = { key: S.keyAt ? !!R[cellAt(S.keyAt[0], S.keyAt[1])] : null, vault: S.vault ? !!(S.vault.contents || []).every(c => R[cellAt(c.x, c.y)]) : null,
      shrine: S.shrine ? !!R[cellAt(S.shrine.x, S.shrine.y)] : null, ansel: S.ansel ? !!R[cellAt(S.ansel.x, S.ansel.y)] : null,
      candle: S.niche ? !!R[cellAt(S.niche.x, S.niche.y)] : (stageOf() === 1 ? !!R[cellAt(32.5, 12.5)] : null), lore: S.lorePos ? !!R[cellAt(S.lorePos[0], S.lorePos[1])] : null,
      gate: LEVEL.gatePath ? !!R[cellAt(LEVEL.gatePath[0], LEVEL.gatePath[1])] : !!R[cellAt(17.5, 10.5)], soft: [] };
    // softlock: from every reachable cell of ours you can get back to the start (with the key/wall state you'd have)
    for (const i of S.cells) { if (!R[i] || !stand(i)) continue; const B = bfs(i, key, wallOpen); if (!B[start]) res.soft.push([i % MW, (i / MW) | 0]); }
    res.token = S.tokenPos ? !!R[cellAt(S.tokenPos[0], S.tokenPos[1])] : null; res.order = S.order ? ordOpen : null; res.dial = S.dial ? !!R[cellAt(S.dial.x, S.dial.y)] : null;
    res.ok = res.soft.length === 0 && res.gate !== false && [res.key, res.vault, res.shrine, res.ansel, res.candle, res.lore, res.token, res.order, res.dial].every(v => v !== false);
    return res;
  };
  M.preHash = () => {   // map hash with every exp01-touched cell put back to its pre-stamp value (must equal the ?exp01=0 hash)
    const S = L(); const U = S ? S.undo : new Map(); let a = 2166136261 >>> 0; const add = v => { a ^= (v * 1000 | 0) & 0xffffffff; a = Math.imul(a, 16777619) >>> 0; };
    for (let i = 0; i < MW * MH; i++) { const u = U.get(i); const so = u ? u[0] : SOLID[i], fh = u ? u[1] : FH[i], ch = u ? u[2] : CH[i], ft = u ? u[3] : FT[i], wt = u ? u[5] : WT[i]; add(so); add(so ? 0 : fh); add(wt); add(ft); add(ch); }
    return a;
  };
  M.touched = () => { const S = L(); return S ? [...S.undo.keys()] : []; };

  // =====================================================================
  // dbg01 (?dbg01=0 turns all of this off)
  // =====================================================================
  if (DBG01) {
    // ---- 1) sealed UPPER/LOWER FLOOR prompt: once per stage (first approach only) ----
    (function floorOnce() {
      const FL = window.M20 && M20.FL; if (!FL || typeof FL.tick !== 'function' || FL._dbg01) return;
      const _t = FL.tick; let st = -1; const seen = new Set(); let nearPrev = null;
      FL.tick = function (dt) {
        const r = _t.apply(this, arguments);
        try {
          const cs = stageOf(); if (cs !== st) { st = cs; seen.clear(); nearPrev = null; }
          const n = FL.near;
          if (!FL.cur && n && n.e && n.e.state === 'sealed') {
            const id = n.e.id;
            if (nearPrev !== id && seen.has(id)) { FL.dbg01Hide = id; }
            if (nearPrev !== id) seen.add(id);
            if (FL.dbg01Hide === id) { FL.dbg01Saved = n; FL.near = null; cnt('floorOnce'); }
            nearPrev = id;
          } else { FL.dbg01Hide = null; if (!n) nearPrev = null; }
        } catch (e) { fail('floorOnce', e); }
        return r;
      }; FL._dbg01 = 1;
    })();

    // ---- 2) story card skipped with Esc: swallow the next Esc (within 1.5 s) so it does not pause ----
    (function escSwallow() {
      if (!window.M9 || typeof M9.closeUI !== 'function') return;
      const _c = M9.closeUI; let until = 0, lastEscDn = -9e9; addEventListener('keydown', e => { if (e.code === 'Escape') lastEscDn = performance.now(); }, true);
      M9.closeUI = function () {
        let byEsc = false, wasScene = false;
        try { wasScene = M9.ui && M9.ui.kind === 'scene'; byEsc = !!(KP.Escape || KP.PadBack || (FEK.esc && performance.now() - lastEscDn < 600)); } catch (e) { }
        const r = _c.apply(this, arguments);
        if (wasScene && byEsc) { until = performance.now() + (FEK.esc ? 4000 : 1500); cnt('sceneEsc'); }
        return r;
      };
      addEventListener('keydown', e => {
        if (e.code !== 'Escape' || !until) return;
        if (performance.now() > until) { until = 0; return; }
        if (FEK.esc && e.repeat) return;
        if (window.OPT && OPT.open) return;          // another overlay is open: leave it alone
        until = 0; e.preventDefault(); e.stopImmediatePropagation(); delete KP.Escape; cnt('escSwallowed');
      }, true);
    })();

    // ---- 3) R with no holy sidearm: say so (once every 4 s) ----
    (function sidearmHint() {
      let last = -99;
      addEventListener('keydown', e => {
        if (e.code !== 'KeyR' || e.repeat) return;
        try {
          if (G.state !== 'play' || G.paused || (window.OPT && OPT.open) || !RUN.on || RUN.hub) return;
          if (P.hasPistol) return;
          const now = performance.now() / 1000; if (now - last < 4) return; last = now;
          toastNow('NO HOLY SIDEARM', 'Find the Consecrated Sidearm relic to use R.', '#c8d8ff', 2.4); cnt('noSidearm');
        } catch (er) { }
      });
    })();

    // ---- 4) EXECUTE / EXECUTED word lifted above the damage number and the +HP label ----
    (function execLift() {
      if (typeof dmgNum !== 'function') return;
      const _d = dmgNum;
      dmgNum = function (x, y, z, txt, col) {
        try { if (txt === 'EXECUTE' || txt === 'EXECUTED') { z = z + 0.9; cnt('execLift'); } } catch (e) { }
        return _d.call(this, x, y, z, txt, col);
      }; copy(_d, dmgNum);
    })();

    // ---- 5) test-only spawn: ?exproom=key|puzzle|rest (use with ?stage=N) puts the player at that room's doorway ----
    (function exproom() {
      const m = /[?&]exproom=([a-z]+)/i.exec(Q); if (!m) return;
      const want = m[1].toLowerCase();
      const KEYS = ['hop', 'climb', 'lids', 'leap', 'loft', 'tomb'], PUZ = ['order', 'skull', 'bell', 'torch', 'dog', 'glass', 'chain', 'dial', 'run'];
      let tries = 0, doneStage = -1;
      const iv = setInterval(() => {
        try {
          if (++tries > 600) { clearInterval(iv); return; }
          if (G.state !== 'play' || !RUN.on || RUN.hub || (window.OPT && OPT.open)) return;
          const S = L(); if (!S || doneStage === (FEK.xr ? S : S.st)) return;
          const list = want === 'key' ? KEYS : want === 'rest' ? ['rest', 'combo', 'shrine'] : PUZ;
          let b = (S.built || []).find(x => list.includes(x.kind));
          let pos = null;
          if (FKK.xr) { const r0 = (S.rooms || []).find(x => list.includes(x.id)); if (r0 && r0.entry && !isSolid(cellAt(r0.entry[0], r0.entry[1]))) pos = [r0.entry[0], r0.entry[1]]; }   // fndK: the room's own entry first
          if (!pos && b && b.door) pos = [b.door[0] + 0.5, b.door[1] + 0.5];
          if (!pos) { const r = (S.rooms || []).find(x => list.includes(x.id)); if (r && r.entry) pos = r.entry; }
          if (want === 'key' && !b) { const r = (S.rooms || []).find(x => KEYS.includes(x.id)); if (r && r.entry) pos = r.entry; }
          doneStage = FEK.xr ? S : S.st;
          if (!pos) { toast('EXPROOM', 'No ' + want + ' room on this stage layout.', '#ffb0a0', 3); M.exproom = { want, st: S.st, ok: false }; return; }
          // stand on the doorway cell, face into the room
          P.x = pos[0]; P.y = pos[1]; P.z = floorAt(pos[0], pos[1]); P.vx = P.vy = P.vz = 0;
          const rm = (S.rooms || []).find(x => list.includes(x.id)) || (S.rooms || [])[0];
          if (rm && rm.box) { const cx = (rm.box[0] + rm.box[2]) / 2, cy = (rm.box[1] + rm.box[3]) / 2; P.ang = Math.atan2(cy - P.y, cx - P.x); }
          if (P.lastSafe) { P.lastSafe.x = P.x; P.lastSafe.y = P.y; P.lastSafe.z = P.z; }
          M.exproom = { want, st: S.st, ok: true, at: [+P.x.toFixed(2), +P.y.toFixed(2)], kind: b && b.kind }; cnt('exproom');
        } catch (e) { fail('exproom', e); }
      }, 250);
    })();
  }
  // =====================================================================
  // fndA: findability (?fndA=0 = dbg01 build exactly; sub-flags fndAplace / fndAmark / fndAmap / fndAtoast / fndAbanner)
  //   place : see buildDeep (extended placement search, no foes / boss / secrets touched)
  //   mark  : a flickering warm fill + a small gold sigil at the corridor mouth of every side room (cheap fills / one sprite, no LEVEL.lights)
  //   map   : minimap mark per doorway (once seen or within ~6 tiles), a green tick once solved
  //   toast : first time within ~5 tiles of a doorway in a stage: 'A side passage... something waits beyond.'
  //   banner: the room's tip is pinned as a small banner while you stand in that room; the generic TIP box and NEW: banners wait outside rooms
  // =====================================================================
  const KEYK = ['hop', 'climb', 'lids', 'leap', 'loft', 'tomb'];
  function dws(S) {   // the doorways of this stage (stages 2-10): one per built room
    if (!S) return [];
    if (S.dw && S.dwN === S.built.length) return S.dw;
    S.dwN = S.built.length; S.dw = [];
    for (const b of S.built) { if (!b.dcells || !b.dcells.length) continue; const m = b.dcells[b.dcells.length - 1]; S.dw.push({ b, kind: b.kind, mx: m[0] + 0.5, my: m[1] + 0.5, tx: b.door[0] + 0.5, ty: b.door[1] + 0.5, known: false, ph: (m[0] * 7 + m[1] * 13) % 6.28 }); }
    return S.dw;
  }
  function doorLights(S) {
    const out = [];
    for (const b of S.built) { if (!b.dcells || !b.dcells.length) continue; const m = b.dcells[b.dcells.length - 1]; out.push({ x: m[0] + 0.5, y: m[1] + 0.5, r: 3.1, i: 1.0, c: [1.0, 0.68, 0.26], flicker: true }); }
    return out;
  }
  function solvedK(S, kind) {
    const E = ex(), st = S.st;
    if (KEYK.includes(kind)) return !!(E.keys[st] || E.vault[st]);
    if (kind === 'dial') return !!E.used['dial' + st];
    if (kind === 'run') return !!E.used['run' + st];
    if (kind === 'rest' || kind === 'combo') return !!(E.vault[st] || (!S.vault && E.shrine[st]));
    if (kind === 'shrine') return !!(E.shrine[st] || E.tokens[st]);
    return !!E.used['ord' + st];   // skull / bell / torch / dog / glass / chain
  }
  M.dws = () => { const S = L(); return S ? dws(S).map(d => ({ kind: d.kind, mx: d.mx, my: d.my, known: d.known, solved: solvedK(S, d.kind) })) : []; };
  const inRoomNow = () => { const S = L(); if (!S || !S.rooms) return null; for (const r of S.rooms) if (r.box && inBox(r.box, P.x, P.y)) return r; return null; };
  M.inRoom = () => { const r = inRoomNow(); return r ? { id: r.id, kind: r.kind, bk: r.bk } : null; };
  function sigilArt() {
    if (Engine.tex.ex_sigil) return;
    mkTex('ex_sigil', 16, 16, x => { const R = (c, a, b, w, h) => { x.fillStyle = c; x.fillRect(a, b, w, h); };
      // a small gold rune: a diamond ring around a dot, four ticks; dark rim so it reads against any wall
      const D = '#2a1a04', G1 = '#8a5e0c', G2 = '#d8a010', G3 = '#ffd84a', G4 = '#fff4b8';
      const dia = (r, c) => { for (let k = 0; k <= r; k++) { R(c, 8 - r + k - 0, 8 - k - 1 + 0, 1, 1); R(c, 7 + r - k, 8 - k - 1, 1, 1); R(c, 8 - r + k, 7 + k, 1, 1); R(c, 7 + r - k, 7 + k, 1, 1); } };
      dia(6, D); dia(5, G1); dia(4, G2); dia(3, G1);
      R(D, 6, 6, 4, 4); R(G3, 7, 7, 2, 2); R(G4, 7, 7, 1, 1);
      R(G3, 7, 0, 2, 2); R(G3, 7, 14, 2, 2); R(G3, 0, 7, 2, 2); R(G3, 14, 7, 2, 2); });
  }
  if (FK.mark && typeof collectSprites === 'function') {
    const _cs4 = collectSprites;
    collectSprites = function (cam) {
      const S0 = _cs4.apply(this, arguments);
      try {
        const S = L(); if (!S || (G.state !== 'play' && G.state !== 'pick') || S.st < 2) return S0;
        const dw = dws(S); if (!dw.length) return S0; sigilArt();
        const t = G.t || 0, gl = (x, y, z, w, h, al, c) => S0.push({ tex: 'glow_w', x, y, z, w, h, add: true, alpha: al, lit: false, tint: [c[0], c[1], c[2], 1] });
        for (const d of dw) {
          const dist = Math.hypot(d.mx - P.x, d.my - P.y); if (dist > 30) continue;
          const done = solvedK(S, d.kind), fl = 0.62 + 0.2 * Math.sin(t * 8 + d.ph) + 0.12 * Math.sin(t * 21 + d.ph * 2), z0 = FH[I(d.mx | 0, d.my | 0)] || 0;
          const k = done ? 0.38 : 1;
          S0.push({ tex: 'ex_sigil', x: d.mx, y: d.my, z: z0 + 0.75 + 0.03 * Math.sin(t * 1.7 + d.ph), w: 0.6, h: 0.6, lit: false, glow: 0.55 * fl * k, alpha: 0.95 * (done ? 0.7 : 1) });
          gl(d.mx, d.my, z0 + 1.05, 1.0, 1.0, 0.26 * fl * k, [255, 190, 80]);
          if (!done) gl(d.mx, d.my, z0 + 0.04, 0.9, 0.3, 0.22 * fl, [255, 170, 70]);
        }
      } catch (e) { fail('sigil', e); }
      return S0;
    }; copy(_cs4, collectSprites);
  }
  // ---- per tick: doorway discovery, the side-passage toast, room banner state, TIP / NEW: hold ----
  const heldTips = [], heldToasts = []; let dwFrame = 0, toastWait = 0, pinRoom = null;
  function fndTick(dt) {
    const S = L(); if (!S || G.state !== 'play' || G.paused) return;
    if (FK.map || FK.toast || FK.mark) {
      const dw = dws(S);
      if (dw.length) {
        dwFrame++;
        for (const d of dw) {
          const dist = Math.hypot(d.mx - P.x, d.my - P.y);
          if (!d.known && dist < 6.5) d.known = true;
          else if (!d.known && dist < 16 && dwFrame % 6 === 0 && Math.cos(Math.atan2(d.my - P.y, d.mx - P.x) - P.ang) > 0.45 && losCells(P.x, P.y, d.mx, d.my)) d.known = true;
        }
        if (FK.toast && !RUN.hub) {
          const E = ex();
          if (!E.used['fndp' + S.st] && !inRoomNow()) {
            let near = false; for (const d of dw) { const dist = Math.hypot(d.mx - P.x, d.my - P.y); if (dist < (FEK.toast ? 7.5 : 5.2) && (dist < 3 || losCells(P.x, P.y, d.mx, d.my))) { near = true; break; } }
            if (near) { toastWait += dt; if (!toastBusy() || toastWait > (FEK.toast ? 0.35 : 2.5)) { E.used['fndp' + S.st] = 1; toast('A side passage...', 'Something waits beyond.', '#ffe9a0', 4); cnt('fndToast'); } } else toastWait = 0;
          }
        }
      }
    }
    if (FK.banner) {
      const r = inRoomNow(); pinRoom = r;
      if (r) {
        if (window.TIPS) {
          while (TIPS.q.length) heldTips.push(TIPS.q.shift());
          if (TIPS.cur) { if (!TIPS.cur.out && TIPS.t < 0.6) { TIPS.seen[TIPS.cur.id] = 0; heldTips.push(TIPS.cur.id); TIPS.cur = null; } else if (!TIPS.cur.out) TIPS.cur.out = 0.001; }
        }
        if (G.toasts) for (let i = G.toasts.length - 1; i >= 0; i--) { const o = G.toasts[i]; if (typeof o.t1 === 'string' && /^NEW: /.test(o.t1)) { if (!heldToasts.some(h => h[0] === o.t1)) heldToasts.push([o.t1, o.t2, o.col, o.dur]); G.toasts.splice(i, 1); } }
        if (window.M54 && M54.q) for (let i = M54.q.length - 1; i >= 0; i--) { const o = M54.q[i]; if (typeof o.t1 === 'string' && /^NEW: /.test(o.t1)) { if (!heldToasts.some(h => h[0] === o.t1)) heldToasts.push([o.t1, o.t2, o.col, o.dur]); M54.q.splice(i, 1); } }
      } else {
        if (heldTips.length && window.TIPS && !TIPS.cur && !TIPS.q.length) { const id = heldTips.shift(); if (!TIPS.seen[id]) TIPS.q.push(id); }
        else if (heldTips.length && window.TIPS) { /* wait for the slot */ }
        if (heldToasts.length && !toastBusy() && G.state === 'play') { const h = heldToasts.shift(); toast(h[0], h[1], h[2], h[3]); }
      }
    }
  }
  if (window.M9 && M9.on) M9.on('tick', dt => { try { fndTick(dt); } catch (e) { fail('fndTick', e); } });
  if (FK.banner) {
    // the generic TIP box never draws while you are inside one of our rooms (its text is handled above; it comes back outside)
    try { if (window.TIPS && TIPS.draw) { const _td = TIPS.draw; TIPS.draw = function (ctx) { try { if (inRoomNow()) return; } catch (e) { } return _td.apply(this, arguments); }; copy(_td, TIPS.draw); } } catch (e) { fail('tipdraw', e); }
    try { if (window.TIPS && TIPS.fire) { const _tf2 = TIPS.fire; TIPS.fire = function (id) { try { if (inRoomNow()) return; } catch (e) { } return _tf2.apply(this, arguments); }; copy(_tf2, TIPS.fire); } } catch (e) { fail('tipfire', e); }
    // pinned room banner: the room's own tip, small, under any toast, while you stand inside it and it still applies
    const tipOf = r => { const S = L(); if (!S) return null; const b = r.box; for (const tp of S.tips) { if (tp.x >= b[0] - 1.5 && tp.x < b[2] + 1.5 && tp.y >= b[1] - 1.5 && tp.y < b[3] + 1.5 && (!tp.need || tp.need())) return tp; } return null; };
    if (window.M8DRAW) M8DRAW.push(function (ctx) {
      try {
        if (G.state !== 'play' || G.paused || !RUN.on || RUN.hub) return false; const S = L(); const r = pinRoom; if (!S || !r || r.kind === 'vault' || !inBox(r.box, P.x, P.y)) return false;
        if (G.boss && G.boss.alive && G.boss.awake) return false;
        if (FEK.ban && G.bigText) return false;   // fndE: the area banner (PENDULUM NAVE, etc.) has the middle first; the room banner waits
        const tp = tipOf(r); if (!tp) return false;
        if (window.FNDG && FNDG.k.tips && G.toasts && G.toasts.some(o => o && o.t < o.dur)) return false;   // fndG: one box at a time, the room banner waits while a toast is up
        if (r.bk) { const bb = S.built.find(b => b.kind === r.bk); if (bb && solvedK(S, bb.kind)) return false; }
        for (const o of (G.toasts || [])) if (o && o.t1 === tp.t[0]) return false;   // the toast with the same words is up: don't double it
        const FB = FEK.ban && typeof tfLayout === 'function' && typeof tfLines === 'function', bw = FB ? 248 : Math.min(300, W - 172), x = FB ? 148 : Math.round((W - 78 - bw) / 2 + 4), y = FB ? ((window.FNDG && FNDG.mm) ? 84 : 72) : Math.max(22, Math.round((G.toastBot || 0) + 3)), bh = FB ? 54 : 30;
        ctx.save(); ctx.globalAlpha = 0.92; ctx.fillStyle = 'rgba(14,3,22,0.78)'; ctx.fillRect(x, y, bw, bh); ctx.fillStyle = 'rgba(240,192,64,0.7)'; ctx.fillRect(x, y, bw, 1); ctx.fillRect(x, y + bh - 1, bw, 1); ctx.fillRect(x, y, 2, bh);
        if (FB) {   // fndE: fixed slot right of the build list, fixed size, layout cached per tip so it never re-wraps
          const ck = tp.t[0] + '|' + tp.t[1]; let c = feBan[ck]; if (!c) c = feBan[ck] = { a: tfLayout(tp.t[0] || '', bw - 14, 1, 2, true), b: tfLayout(tp.t[1] || '', bw - 14, 1, 3, true) };
          tfLines(ctx, c.a, x + 7, y + 4, '#ffe080', 'left', 9); tfLines(ctx, c.b, x + 7, y + 6 + 9 * c.a.length, '#ece0f4', 'left', 9); feBanAt = performance.now(); if (window.FNDG) { FNDG.banAt = feBanAt; FNDG.banBox = [x, y, bw, bh]; }
        } else {
        text(ctx, tp.t[0], x + 7, y + 3, '#ffe080', 'left', 0.72);
        if (typeof fitBlock === 'function') fitBlock(ctx, tp.t[1] || '', x + 7, y + 13, bw - 12, 15, '#ece0f4', 'left'); else text(ctx, tp.t[1] || '', x + 7, y + 14, '#ece0f4', 'left', 0.7);
        }
        ctx.restore(); return true;
      } catch (e) { fail('pin', e); return false; }
    });
  }
  // minimap: a gold diamond per doorway (once seen / near), a green tick once solved. Drawn only when the map itself was drawn this frame.
  if (FK.map && typeof drawRunHUD === 'function') {
    const _rh4 = drawRunHUD;
    drawRunHUD = function (ctx) {
      const r = _rh4.apply(this, arguments);
      try {
        const S = L(); const B = G.m20mmBox;
        if (S && B && G.state === 'play' && !(G.combo >= 3 && G.comboT > 0)) {
          const CW = (window.FNDG && FNDG.mm) ? 30 : 24, CHh = (window.FNDG && FNDG.mm) ? 19 : 16, PX = 3, X0 = B[0] + 3, Y0 = B[2] + 3, ox = Math.floor(P.x) - (CW >> 1), oy = Math.floor(P.y) - (CHh >> 1), pu = 0.65 + 0.35 * Math.sin(G.t * 5);
          for (const d of dws(S)) {
            if (!d.known) continue; const cx = (d.mx | 0) - ox, cy = (d.my | 0) - oy; if (cx < 0 || cy < 0 || cx >= CW || cy >= CHh) continue;
            const x = X0 + cx * PX, y = Y0 + cy * PX, done = solvedK(S, d.kind);
            ctx.save();
            if (done) { ctx.globalAlpha = 0.95; ctx.fillStyle = '#0c2a18'; ctx.fillRect(x - 1, y - 1, 5, 5); ctx.fillStyle = '#7dffb0'; ctx.fillRect(x, y + 1, 1, 1); ctx.fillRect(x + 1, y + 2, 1, 1); ctx.fillRect(x + 2, y, 1, 1); ctx.fillRect(x + 2, y + 1, 1, 1); }
            else if (FEK.map) { const q = 0.5 + 0.5 * Math.sin(G.t * 6 + d.ph); ctx.globalAlpha = 0.7 + 0.3 * q; ctx.fillStyle = '#2a1a04'; ctx.fillRect(x - 3, y - 3, 9, 9); ctx.fillStyle = '#ffd84a'; ctx.fillRect(x + 1, y - 3, 1, 1); ctx.fillRect(x, y - 2, 3, 1); ctx.fillRect(x - 1, y - 1, 5, 1); ctx.fillRect(x - 2, y, 7, 1); ctx.fillRect(x - 1, y + 1, 5, 1); ctx.fillRect(x, y + 2, 3, 1); ctx.fillRect(x + 1, y + 3, 1, 1); ctx.fillStyle = '#fff4b8'; ctx.fillRect(x, y, 3, 1); ctx.fillRect(x + 1, y - 1, 1, 3); ctx.globalAlpha = 0.25 + 0.45 * q; ctx.fillStyle = '#ffe9a0'; ctx.fillRect(x - 3, y + 1, 1, 1); ctx.fillRect(x + 5, y + 1, 1, 1); ctx.fillRect(x + 1, y - 4, 1, 1); ctx.fillRect(x + 1, y + 4, 1, 1); }
            else { ctx.globalAlpha = 0.55 + 0.45 * pu; ctx.fillStyle = '#2a1a04'; ctx.fillRect(x - 1, y - 1, 5, 5); ctx.fillStyle = '#ffd84a'; ctx.fillRect(x + 1, y - 1, 1, 1); ctx.fillRect(x, y, 3, 1); ctx.fillRect(x - 1, y + 1, 5, 1); ctx.fillRect(x, y + 2, 3, 1); ctx.fillRect(x + 1, y + 3, 1, 1); ctx.fillStyle = '#fff4b8'; ctx.fillRect(x + 1, y + 1, 1, 1); }
            ctx.restore();
          }
        }
      } catch (e) { fail('mmap', e); }
      return r;
    }; copy(_rh4, drawRunHUD);
  }
  M.T = T; M.T2 = T2; M.STORY = STORY; M.dbg = () => { const S = L(); return S ? { st: S.st, built: S.built, keyAt: S.keyAt, vault: S.vault && { x: S.vault.x, y: S.vault.y, open: S.vault.open }, shrine: S.shrine, ansel: S.ansel && [S.ansel.x, S.ansel.y], hooks: LEVEL.hooks.map(h => [h.id, +(+h.x).toFixed(2), +(+h.y).toFixed(2), h.used]), lids: S.lids.map(l => [l.x, l.y, l.st]), zones: S.zones, rooms: S.rooms, cells: S.cells.size, exp: RUN.exp, n: M.n, err: M.err, order: S.order && { kind: S.order.kind, seq: S.order.seq, got: S.order.got, solved: S.order.solved, wall: S.order.wall, hooks: S.order.hooks.map(h => [+h.x.toFixed(2), +h.y.toFixed(2), h.z, h.n, h.lit]) }, gates: S.gates.map(g => [g.id, g.x, g.y, g.state]), plates: S.plates.map(p => [p.x, p.y, p.hold || 0]), tokenPos: S.tokenPos, lorePos: S.lorePos, dial: S.dial, route: S.route, lids2: S.lids.map(l => [l.x, l.y, l.cyc ? l.cyc.ph : null, l.st]) } : { none: 1, n: M.n, err: M.err }; };
})();
