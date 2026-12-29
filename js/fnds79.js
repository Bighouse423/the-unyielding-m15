// ===== fndS79d: Hand-authored per-character polygon rigs for attacks & cape/weapon-safe walks =====
// Visual-only texture bake at load/bake time. Zero per-frame cost. ?fndS79=0 disables.
// Leaves s_vknight attacks & walks untouched, and leaves s_spider to fndS78a.
(function () {
  'use strict';
  const Q = new URLSearchParams(location.search);
  const M = window.FNDS79 = { v: 'fndS79d', on: Q.get('fndS79') !== '0', fixed: [], skipped: [], err: [], ms: 0, passes: 0, reused: 0, grown: 0, restaled: 0, recoloured: 0 };
  if (!M.on) return;
  if (typeof Engine === 'undefined' || !Engine.tex) return;
  const T = Engine.tex;

  // Hand-authored per-character attack rigs (coordinates normalized 0..1 over alpha bbox [l..r, top..bot]):
  //   mode: 'rig' (exact polygon rigid-part compositing + local-color body-only inpaint + shoulder bridge)
  //         'warp' (smooth whole-sprite warp for winged/quad/wisp/maiden/scroll-caster)
  //   parts: [{ poly: [[x,y],...], p: [px,py], sh?: [sx,sy], side: -1|1 }]
  //   body:  [xMin, xMax, yTop, yBot] interior torso/leg bounds for local-color inpaint (outside -> transparent!)
  //   style: 'dual_slam' | 'heavy_overhead' | 'cleave' | 'thrust' | 'flail' | 'mace' | 'staff' | 'claw'
  const TARGETS = {
    // ---- Stage Bosses ----
    s_colossus: {
      mode: 'rig', style: 'dual_slam', body: [0.24, 0.76, 0.12, 0.98],
      parts: [
        { side: -1, p: [0.24, 0.24], sh: [0.28, 0.24], poly: [[0.00, 0.18], [0.27, 0.14], [0.28, 0.44], [0.23, 0.78], [0.00, 0.78]] },
        { side:  1, p: [0.76, 0.24], sh: [0.72, 0.24], poly: [[0.73, 0.14], [1.00, 0.18], [1.00, 0.78], [0.77, 0.78], [0.72, 0.44]] }
      ]
    },
    s_uknight: {
      mode: 'rig', style: 'cleave', body: [0.16, 0.74, 0.14, 0.98],
      parts: [
        { side: -1, p: [0.34, 0.30], sh: [0.36, 0.26], poly: [[0.14, 0.22], [0.42, 0.22], [0.43, 0.44], [0.38, 1.00], [0.20, 1.00], [0.17, 0.44]] }
      ]
    },
    s_witch: { mode: 'warp', style: 'caster' },
    s_lich: {
      mode: 'rig', upWep: 1, style: 'staff', body: [0.26, 0.78, 0.14, 0.98],
      parts: [
        { side: -1, p: [0.30, 0.34], sh: [0.34, 0.32], poly: [[0.00, 0.00], [0.34, 0.00], [0.34, 0.48], [0.26, 0.64], [0.00, 0.64]] }
      ]
    },
    s_matriarch: { mode: 'warp', style: 'winged' },
    s_hellalpha: { mode: 'warp', style: 'pounce' },

    // ---- Crypt Boss ----
    s_m13blackbaron: { mode: 'warp', style: 'pounce' },

    // ---- 20 m20 Floor Bosses ----
    s_m20forgefather: {
      mode: 'rig', style: 'heavy_overhead', body: [0.34, 0.88, 0.12, 0.98],
      parts: [
        { side: -1, p: [0.34, 0.26], sh: [0.38, 0.24], poly: [[0.00, 0.38], [0.24, 0.24], [0.40, 0.24], [0.42, 0.54], [0.34, 0.78], [0.00, 0.78]] }
      ]
    },
    s_m20roofer: {
      mode: 'rig', style: 'heavy_overhead', body: [0.28, 0.90, 0.10, 0.98],
      parts: [
        { side: -1, p: [0.26, 0.30], sh: [0.32, 0.28], poly: [[0.00, 0.56], [0.18, 0.28], [0.34, 0.28], [0.34, 0.64], [0.27, 0.98], [0.00, 0.98]] }
      ]
    },
    s_m20gravewarden: { mode: 'warp', style: 'pounce' },
    s_m20lanista: {
      mode: 'rig', upWep: 1, style: 'thrust', body: [0.12, 0.74, 0.12, 0.98],
      parts: [
        { side: 1, p: [0.74, 0.42], sh: [0.68, 0.32], poly: [[0.72, 0.00], [1.00, 0.00], [1.00, 0.56], [0.96, 1.00], [0.68, 1.00], [0.70, 0.40]] }
      ]
    },
    s_m20champion: {
      mode: 'rig', style: 'cleave', body: [0.30, 0.86, 0.12, 0.98],
      parts: [
        { side: -1, p: [0.32, 0.32], sh: [0.38, 0.28], poly: [[0.00, 0.46], [0.22, 0.26], [0.34, 0.26], [0.30, 0.54], [0.16, 0.90], [0.00, 0.90]] }
      ]
    },
    s_m20captain: {
      mode: 'rig', upWep: 1, style: 'thrust', body: [0.30, 0.76, 0.16, 0.98],
      parts: [
        { side: -1, p: [0.32, 0.38], sh: [0.36, 0.34], poly: [[0.00, 0.00], [0.32, 0.00], [0.35, 0.48], [0.26, 0.78], [0.00, 0.78]] }
      ]
    },
    s_m20debtreaper: {
      mode: 'rig', upWep: 1, style: 'mace', body: [0.32, 0.86, 0.12, 0.98],
      parts: [
        { side: -1, p: [0.32, 0.34], sh: [0.36, 0.30], poly: [[0.00, 0.00], [0.36, 0.00], [0.38, 0.46], [0.30, 0.66], [0.00, 0.66]] }
      ]
    },
    s_m20horologist: {
      mode: 'rig', style: 'dual_slam', body: [0.26, 0.76, 0.12, 0.98],
      parts: [
        { side: -1, p: [0.28, 0.30], sh: [0.34, 0.28], poly: [[0.00, 0.42], [0.22, 0.24], [0.32, 0.26], [0.28, 0.56], [0.14, 0.96], [0.00, 0.96]] },
        { side:  1, p: [0.74, 0.30], sh: [0.68, 0.28], poly: [[0.70, 0.26], [0.82, 0.24], [1.00, 0.42], [1.00, 0.96], [0.84, 0.96], [0.72, 0.56]] }
      ]
    },
    s_m20huntmaster: { mode: 'warp', style: 'caster' },
    s_m20abbot: {
      mode: 'rig', style: 'flail', body: [0.32, 0.88, 0.10, 0.98],
      parts: [
        { side: -1, p: [0.34, 0.30], sh: [0.40, 0.28], poly: [[0.00, 0.24], [0.38, 0.24], [0.38, 0.48], [0.30, 0.74], [0.00, 0.74]] }
      ]
    },
    s_m20ashherald: {
      mode: 'rig', style: 'flail', body: [0.30, 0.86, 0.12, 0.98],
      parts: [
        { side: -1, p: [0.32, 0.36], sh: [0.38, 0.32], poly: [[0.00, 0.32], [0.34, 0.32], [0.34, 0.56], [0.28, 0.80], [0.00, 0.80]] }
      ]
    },
    s_m20assembler: {
      mode: 'rig', style: 'dual_slam', body: [0.28, 0.74, 0.10, 0.98],
      parts: [
        { side: -1, p: [0.28, 0.26], sh: [0.34, 0.26], poly: [[0.00, 0.20], [0.30, 0.18], [0.30, 0.54], [0.26, 0.84], [0.00, 0.84]] },
        { side:  1, p: [0.74, 0.26], sh: [0.68, 0.26], poly: [[0.72, 0.18], [1.00, 0.20], [1.00, 0.84], [0.72, 0.84], [0.72, 0.54]] }
      ]
    },
    s_m20boghag: {
      mode: 'rig', upWep: 1, style: 'staff', body: [0.24, 0.88, 0.14, 0.98],
      parts: [
        { side: -1, p: [0.24, 0.34], sh: [0.30, 0.32], poly: [[0.00, 0.00], [0.26, 0.00], [0.28, 0.48], [0.24, 0.96], [0.00, 0.96]] }
      ]
    },
    s_m20oathbound: { mode: 'warp', style: 'pounce' },
    s_m20osssaint: {
      mode: 'rig', style: 'flail', body: [0.32, 0.72, 0.12, 0.98],
      parts: [
        { side: -1, p: [0.34, 0.34], sh: [0.40, 0.30], poly: [[0.00, 0.30], [0.36, 0.30], [0.36, 0.52], [0.28, 0.76], [0.00, 0.76]] }
      ]
    },
    s_m20soulwright: {
      mode: 'rig', upWep: 1, style: 'staff', body: [0.28, 0.86, 0.10, 0.98],
      parts: [
        { side: -1, p: [0.32, 0.32], sh: [0.38, 0.30], poly: [[0.00, 0.20], [0.36, 0.20], [0.36, 0.50], [0.26, 0.56], [0.00, 0.56]] }
      ]
    },
    s_m20spire: {
      mode: 'rig', upWep: 1, style: 'thrust', body: [0.30, 0.84, 0.12, 0.98],
      parts: [
        { side: -1, p: [0.34, 0.34], sh: [0.38, 0.32], poly: [[0.00, 0.00], [0.36, 0.00], [0.38, 0.52], [0.30, 0.76], [0.00, 0.76]] }
      ]
    },
    s_m39abbess: {
      mode: 'rig', upWep: 1, style: 'staff', body: [0.26, 0.88, 0.12, 0.98],
      parts: [
        { side: -1, p: [0.28, 0.36], sh: [0.34, 0.34], poly: [[0.00, 0.00], [0.28, 0.00], [0.30, 0.48], [0.24, 0.96], [0.00, 0.96]] }
      ]
    },
    s_m20matriarch: { mode: 'warp', style: 'winged' },
    s_m20cistern:   { mode: 'warp', style: 'caster' },

    // ---- Regular, Elite, Floor Foes & Summons ----
    s_m15sexton: { mode: 'warp', style: 'pounce' },
    s_m13butcher: {
      mode: 'rig', style: 'dual_slam', body: [0.26, 0.74, 0.12, 0.98],
      parts: [
        { side: -1, p: [0.26, 0.28], sh: [0.32, 0.26], poly: [[0.00, 0.22], [0.28, 0.22], [0.31, 0.58], [0.26, 0.86], [0.00, 0.86]] },
        { side:  1, p: [0.74, 0.28], sh: [0.68, 0.26], poly: [[0.70, 0.22], [1.00, 0.22], [1.00, 0.96], [0.72, 0.94], [0.72, 0.54]] }
      ]
    },
    s_royalguard: {
      mode: 'rig', upWep: 1, style: 'thrust', body: [0.26, 0.86, 0.16, 0.98],
      parts: [
        { side: -1, p: [0.28, 0.38], sh: [0.34, 0.36], poly: [[0.00, 0.00], [0.26, 0.00], [0.32, 0.44], [0.26, 0.96], [0.00, 0.96]] }
      ]
    },
    s_gladiator: {
      mode: 'rig', upWep: 1, style: 'mace', body: [0.28, 0.88, 0.12, 0.98],
      parts: [
        { side: -1, p: [0.30, 0.32], sh: [0.36, 0.30], poly: [[0.00, 0.08], [0.32, 0.08], [0.34, 0.54], [0.26, 0.64], [0.00, 0.64]] }
      ]
    },
    s_werewolf: {
      mode: 'rig', style: 'claw', body: [0.26, 0.74, 0.10, 0.98],
      parts: [
        { side: -1, p: [0.26, 0.28], sh: [0.32, 0.28], poly: [[0.00, 0.20], [0.28, 0.20], [0.28, 0.56], [0.00, 0.56]] },
        { side:  1, p: [0.74, 0.28], sh: [0.68, 0.28], poly: [[0.72, 0.20], [1.00, 0.20], [1.00, 0.66], [0.70, 0.66]] }
      ]
    },
    s_fzombie: {
      mode: 'rig', style: 'claw', body: [0.24, 0.74, 0.08, 0.98],
      parts: [
        { side: -1, p: [0.30, 0.22], sh: [0.38, 0.22], poly: [[0.00, 0.16], [0.34, 0.16], [0.30, 0.54], [0.00, 0.54]] },
        { side:  1, p: [0.68, 0.24], sh: [0.62, 0.24], poly: [[0.64, 0.18], [1.00, 0.18], [1.00, 0.66], [0.68, 0.66]] }
      ]
    },
    s_azombie: {
      mode: 'rig', style: 'cleave', body: [0.30, 0.84, 0.08, 0.98],
      parts: [
        { side: -1, p: [0.32, 0.30], sh: [0.38, 0.28], poly: [[0.00, 0.34], [0.22, 0.20], [0.36, 0.20], [0.34, 0.58], [0.22, 0.87], [0.00, 0.87]] }
      ]
    },
    s_m38wraith: { mode: 'warp', style: 'wisp' },
    s_m13bastion: {
      mode: 'rig', upWep: 1, style: 'mace', body: [0.26, 0.88, 0.12, 0.98],
      parts: [
        { side: -1, p: [0.28, 0.32], sh: [0.34, 0.30], poly: [[0.00, 0.04], [0.30, 0.04], [0.30, 0.48], [0.00, 0.48]] }
      ]
    },
    s_m20gravedigger: { mode: 'warp', style: 'pounce' },
    s_m14knell: {
      mode: 'rig', style: 'heavy_overhead', body: [0.28, 0.86, 0.12, 0.98],
      parts: [
        { side: -1, p: [0.30, 0.38], sh: [0.36, 0.34], poly: [[0.00, 0.50], [0.20, 0.32], [0.34, 0.32], [0.34, 0.64], [0.24, 0.94], [0.00, 0.94]] }
      ]
    },
    s_m15ferrum: {
      mode: 'rig', upWep: 1, style: 'mace', body: [0.30, 0.84, 0.12, 0.98],
      parts: [
        { side: -1, p: [0.32, 0.32], sh: [0.38, 0.30], poly: [[0.00, 0.00], [0.34, 0.00], [0.36, 0.52], [0.28, 0.58], [0.00, 0.58]] }
      ]
    },
    s_m14penance: {
      mode: 'rig', style: 'flail', body: [0.28, 0.88, 0.12, 0.98],
      parts: [
        { side: -1, p: [0.30, 0.32], sh: [0.36, 0.30], poly: [[0.00, 0.46], [0.22, 0.28], [0.34, 0.28], [0.34, 0.60], [0.24, 0.94], [0.00, 0.94]] }
      ]
    },
    s_penitent: {
      mode: 'warp', style: 'caster' /* rig cut crossed the body; falls back to whole-body warp */, body: [0.18, 0.72, 0.16, 0.98],
      parts: [
        { side: 1, p: [0.68, 0.32], sh: [0.62, 0.30], poly: [[0.64, 0.00], [1.00, 0.00], [1.00, 0.52], [0.66, 0.52]] }
      ]
    },
    s_m38bellringer: { mode: 'warp', style: 'caster' },
    s_m13stalker: {
      mode: 'warp', style: 'wisp' /* rig cut crossed the body; falls back to whole-body warp */, body: [0.26, 0.76, 0.08, 0.98],
      parts: [
        { side: -1, p: [0.28, 0.34], sh: [0.34, 0.32], poly: [[0.00, 0.32], [0.30, 0.32], [0.26, 0.74], [0.00, 0.74]] },
        { side:  1, p: [0.74, 0.34], sh: [0.68, 0.32], poly: [[0.72, 0.32], [1.00, 0.32], [1.00, 0.74], [0.76, 0.74]] }
      ]
    },
    s_m13leaper: {
      mode: 'rig', style: 'claw', body: [0.24, 0.76, 0.10, 0.98],
      parts: [
        { side: -1, p: [0.26, 0.28], sh: [0.34, 0.26], poly: [[0.00, 0.24], [0.28, 0.24], [0.26, 0.84], [0.00, 0.84]] },
        { side:  1, p: [0.74, 0.28], sh: [0.66, 0.26], poly: [[0.72, 0.24], [1.00, 0.24], [1.00, 0.84], [0.74, 0.84]] }
      ]
    },
    s_m14houndmaster: {
      mode: 'rig', style: 'flail', body: [0.26, 0.88, 0.10, 0.98],
      parts: [
        { side: -1, p: [0.28, 0.34], sh: [0.34, 0.30], poly: [[0.00, 0.34], [0.30, 0.30], [0.32, 0.62], [0.26, 1.00], [0.00, 1.00]] }
      ]
    },
    s_m14gargoyle:    { mode: 'warp', style: 'winged' },
    s_m13abbess:      { mode: 'warp', style: 'caster' },
    s_m13cantor:      { mode: 'warp', style: 'caster' },
    s_m14vigil:       { mode: 'warp', style: 'caster' },
    s_m38hurler:      { mode: 'warp', style: 'caster' },
    s_m20arbalest:    { mode: 'warp', style: 'caster' },
    s_m20wight:       { mode: 'warp', style: 'wisp' },
    s_m20wisp:        { mode: 'warp', style: 'wisp' },
    s_voidshade:      { mode: 'warp', style: 'wisp' },
    s_m38maiden:      { mode: 'warp', style: 'maiden' },
    s_m20drowned:     { mode: 'warp', style: 'pounce' },
  };

  // Walk cycle config:
  //   'skip': restore/preserve pre-fndS79 walk (vknight, spider, broodkeeper, phylactery)
  //   'winged' | 'quad' | 'glide': archetype-specific smooth walk
  //   [xL0, xL1, xR0, xR1, yHip]: exact leg-only normalized x-ranges & hip line (excludes capes, weapons, banners!)
  const WALK_CFG = {
    s_vknight:        'skip',
    s_spider:         'skip',
    s_m20broodkeeper: 'skip',
    ic_phylactery:    'skip',

    // Winged flyers
    s_matriarch:      'winged', s_m20matriarch: 'winged', s_m14gargoyle: 'winged',
    s_gargoyle:       'winged', s_bat: 'winged', s_imp: 'winged', s_m20crow: 'winged',
    // Multi-legged crawler
    s_spiderling:     'spider',
    // Quadrupeds
    s_hellalpha:      'quad', s_hellhound: 'quad', s_m20slag: 'quad', s_m20leech: 'quad',
    // Floating / robed gliders
    s_witch:          'glide', s_lich: 'glide', s_ghost: 'glide', s_m38wraith: 'glide',
    s_m20wisp:        'glide', s_voidshade: 'glide', s_m20wight: 'glide', s_m13abbess: 'glide',
    s_m13cantor:      'glide', s_m14vigil: 'glide', s_m20cistern: 'glide', s_m38maiden: 'glide',
    s_m39abbess:      'glide', s_m20boghag: 'glide', s_m20abbot: 'glide', s_m20debtreaper: 'glide',
    s_m20soulwright:  'glide',

    // Hand-authored leg-only bounds [xL0, xL1, xR0, xR1, yHip] excluding capes, robes & held weapons!
    s_uknight:        [0.06, 0.20, 0.43, 0.68, 0.56],
    s_colossus:       [0.23, 0.49, 0.51, 0.77, 0.56],
    s_alphawolf:      [0.22, 0.49, 0.51, 0.78, 0.58],
    s_minotaur:       [0.28, 0.52, 0.53, 0.80, 0.60],
    s_m13blackbaron:  [0.36, 0.52, 0.52, 0.68, 0.60],
    s_m20forgefather: [0.34, 0.58, 0.59, 0.88, 0.64],
    s_m20roofer:      [0.27, 0.55, 0.56, 0.88, 0.64],
    s_m20gravewarden: [0.30, 0.56, 0.57, 0.84, 0.68],
    s_m20lanista:     [0.16, 0.46, 0.47, 0.72, 0.62],
    s_m20champion:    [0.24, 0.49, 0.50, 0.74, 0.62],
    s_m20captain:     [0.28, 0.49, 0.50, 0.72, 0.64],
    s_m20horologist:  [0.26, 0.50, 0.51, 0.74, 0.66],
    s_m20huntmaster:  [0.22, 0.48, 0.49, 0.74, 0.66],
    s_m20ashherald:   [0.30, 0.52, 0.53, 0.74, 0.66],
    s_m20assembler:   [0.26, 0.50, 0.51, 0.76, 0.60],
    s_m20oathbound:   [0.24, 0.50, 0.51, 0.76, 0.64],
    s_m20osssaint:    [0.34, 0.50, 0.51, 0.67, 0.62],
    s_m20spire:       [0.32, 0.54, 0.55, 0.78, 0.64],
    s_m15sexton:      [0.24, 0.52, 0.53, 0.82, 0.66],
    s_m13butcher:     [0.26, 0.50, 0.51, 0.76, 0.64],
    s_royalguard:     [0.26, 0.49, 0.50, 0.72, 0.64],
    s_gladiator:      [0.28, 0.54, 0.55, 0.84, 0.62],
    s_werewolf:       [0.16, 0.49, 0.51, 0.84, 0.60],
    s_fzombie:        [0.14, 0.49, 0.51, 0.82, 0.58],
    s_azombie:        [0.28, 0.56, 0.57, 0.84, 0.62],
    s_m13bastion:     [0.26, 0.50, 0.51, 0.74, 0.64],
    s_m20gravedigger: [0.24, 0.54, 0.55, 0.84, 0.68],
    s_m14knell:       [0.30, 0.54, 0.55, 0.80, 0.66],
    s_m15ferrum:      [0.28, 0.52, 0.53, 0.76, 0.64],
    s_m14penance:     [0.30, 0.54, 0.55, 0.82, 0.64],
    s_penitent:       [0.20, 0.48, 0.49, 0.74, 0.68],
    s_m38bellringer:  [0.22, 0.52, 0.53, 0.84, 0.68],
    s_m13stalker:     'glide',
    s_m13leaper:      [0.18, 0.49, 0.51, 0.82, 0.58],
    s_m14houndmaster: [0.28, 0.54, 0.55, 0.84, 0.64],
  };

  function fail(where, err) {
    if (M.err.length < 24) M.err.push(where + ': ' + (err && err.message || err));
  }

  function targetOf(name) {
    if (typeof name !== 'string') return null;
    const at = name.indexOf('@');
    if (at <= 0) return null;
    const spr = name.slice(0, at);
    return TARGETS[spr] ? spr : null;
  }

  function attackOf(name, spr) {
    const parts = name.slice(spr.length + 1).split('@');
    if (parts.slice(1).some(p => p !== 's51' && p !== 's56')) return null;
    const first = parts[0];
    let m;
    if ((m = /^s51_(u[12]|s[123]|r1)$/.exec(first))) return { kind: 's51', f: m[1] };
    if ((m = /^r21(u0|u1|u15|u2|s1|s12|s2|s23|s3|r0|r1|r2)$/.exec(first))) return { kind: 'r21', f: m[1] };
    if ((m = /^r24([a-zA-Z]+).(u0|u1|u15|u2|s1|s12|s2|s23|s3|r0|r1|r2)$/.exec(first))) return { kind: 'r24', move: m[1], f: m[2] };
    if ((m = /^(a[12])[LR]?$/.exec(first))) return { kind: 'a', f: m[1] };
    return null;
  }

  function walkOf(name) {
    if (typeof name !== 'string') return null;
    const at = name.indexOf('@');
    if (at <= 0) return null;
    const spr = name.slice(0, at);
    if (WALK_CFG[spr] === 'skip') return null;
    const parts = name.slice(at + 1).split('@');
    if (parts.slice(1).some(p => p !== 's51' && p !== 's56')) return null;
    const first = parts[0];
    let m;
    if ((m = /^s51_w(\d+)$/.exec(first))) return { spr, idx: +m[1], n: 6 };
    // Cycle lengths as played: fndw25 g = 12, fndr21 w = 12, fndr24 w = 8.
    if ((m = /^(r21|r24)([wg])(\d+)$/.exec(first))) return { spr, idx: +m[3], n: (m[1] === 'r24' && m[2] === 'w') ? 8 : 12 };
    // Legacy two-step walk: opposite extremes (PI/2 and 3PI/2); 0 and PI displace nothing.
    if ((m = /^w(\d+)$/.exec(first))) return { spr, idx: ((+m[1]) & 1) ? 1 : 3, n: 4 };
    return null;
  }

  const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  function pointInPoly(x, y, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
      if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / ((yj - yi) || 1e-9) + xi)) inside = !inside;
    }
    return inside;
  }

  const ANAT = Object.create(null);
  function sameColours(A) {
    const idx = A.probe, val = A.probeC, d = A.data;
    for (let i = 0; i < idx.length; i++) if (d[idx[i]] !== val[i]) return false;
    return true;
  }
  function anatomy(spr) {
    const base = T[spr];
    if (!base || !base.d || base.w < 4 || base.h < 4) return null;
    // fndS38 regrades base sprites in place, so identity alone misses colour changes.
    const old = ANAT[spr];
    if (old && old.data === base.d && old.W === base.w && old.H === base.h && sameColours(old)) return old;
    if (old) { delete RIGS[spr]; delete ANAT[spr]; M.restaled++; }
    const W = base.w, H = base.h, d = base.d;
    let l = W, r = -1, top = H, bot = -1;
    const edge = [];
    for (let y = 0; y < H; y++) {
      const off = y * W;
      let rl = W, rr = -1;
      for (let x = 0; x < W; x++) {
        if ((d[off + x] >>> 24) >= 16) {
          if (x < rl) rl = x;
          if (x > rr) rr = x;
        }
      }
      if (rr >= rl) {
        if (rl < l) l = rl; if (rr > r) r = rr;
        if (y < top) top = y; if (y > bot) bot = y;
        if ((y & 3) === 0) edge.push(rl, y, rr, y);
      }
    }
    if (bot <= top) return null;
    const bw = Math.max(1, r - l + 1), bh = Math.max(1, bot - top + 1);
    const cx = (l + r) * 0.5;
    const probe = [], probeC = [];
    const area = bw * bh, stride = Math.max(1, Math.floor(area / 96));
    for (let q = stride >> 1, n = 0; q < area && probe.length < 48; q += stride, n++) {
      let i = (top + ((q / bw) | 0)) * W + l + (q % bw);
      if ((d[i] >>> 24) >= 200) { probe.push(i); probeC.push(d[i]); }
    }
    return (ANAT[spr] = { W, H, data: d, l, r, top, bot, bw, bh, cx, edge, probe, probeC, env: {} });
  }

  // Placement used by fndS79d. Kept only as the frame of reference for choosing swing
  // amplitude, so corrected anchors do not change the approved poses.
  function fitOffsetOf(name, tex, A) {
    const fw = tex.w, fh = tex.h, W = A.W, H = A.H;
    const first = name.slice(name.indexOf('@') + 1).split('@')[0];
    const ox = Math.floor((fw - W) * 0.5);
    if (first.indexOf('s51_') === 0) return { ox, oy: Math.max(0, fh - H - 2) };
    if (first === 'a1' || first === 'a2' || first === 'w1' || first === 'w2') return { ox, oy: Math.max(0, fh - H) };
    let bot = -1;
    for (let y = fh - 1; y >= 0; y--) {
      const off = y * fw;
      for (let x = 0; x < fw; x++) if ((tex.d[off + x] >>> 24) >= 16) { bot = y; break; }
      if (bot >= 0) break;
    }
    const oy = bot >= 0 ? Math.max(0, Math.min(fh - H, bot - A.bot)) : Math.max(0, fh - H);
    return { ox, oy };
  }

  // Bottom padding fndS51 gives elastic frames. At write time FNDS51.elastic is not filled
  // yet, so fall back to the same rule buildElasticSet uses.
  function s51PadB(spr, key, H) {
    const E = window.FNDS51 && FNDS51.elastic && FNDS51.elastic[spr];
    const f = E && E[key];
    if (f && typeof f.dz === 'number') return Math.round(f.dz * H);
    if (typeof EDEF === 'undefined') return 0;
    let type = null, d = null;
    for (const t in EDEF) { const e = EDEF[t]; if (e && e.spr === spr && (!d || (e.boss && !d.boss))) { type = t; d = e; } }
    if (!d) return 0;
    const t = type.toLowerCase();
    const air = /ghost|voidshade|wisp|wraith|spirit|phantom|shade/.test(t) || d.mat === 'ecto' || d.fly || /bat|imp|gargoyle|crow|murder|matriarch/.test(t);
    return air ? Math.max(4, Math.round(H * 0.08)) : 0;
  }

  // Where the renderer expects the base sprite inside this canvas.
  function offsetOf(name, tex, A) {
    const F = window.FNDS74;
    if (F && F.on && typeof F._offset === 'function') {
      let desc, swapped = false;
      try {
        desc = Object.getOwnPropertyDescriptor(T, name);
        if (!desc || desc.value !== tex) {
          // _offset reads Engine.tex[name]; inside the write hook that still holds the old value.
          if (!desc || desc.configurable) { odp.call(Object, T, name, { value: tex, writable: true, enumerable: true, configurable: true }); swapped = true; }
        }
        if (swapped || (desc && desc.value === tex)) {
          const o = F._offset(name);
          if (o && isFinite(o.ox) && isFinite(o.oy)) return { ox: Math.floor(o.ox), oy: Math.floor(o.oy), live: !!tex.f74 };
        }
      } catch (e) { fail('offset ' + name, e); }
      finally {
        if (swapped) { if (desc) odp.call(Object, T, name, desc); else delete T[name]; }
      }
    }
    const e = tex.f76, bw = e ? e.w : tex.w, bh = e ? e.h : tex.h;
    const at = name.indexOf('@'), first = name.slice(at + 1).split('@')[0];
    const pb = first.indexOf('s51_') === 0 ? s51PadB(name.slice(0, at), first.slice(4), A.H) : 0;
    return { ox: Math.floor((bw - A.W) * 0.5) + (e ? e.side : 0), oy: bh - A.H - pb + (e ? e.top : 0), live: false };
  }

  // Grow a canvas through fndS74's f76 padding, which drawSprites compensates at draw time.
  function layout(tex, off, side, top, bottom) {
    side = Math.max(0, Math.ceil(side - 1e-6)); top = Math.max(0, Math.ceil(top - 1e-6)); bottom = Math.max(0, Math.ceil(bottom - 1e-6));
    if (!off.live || !(side || top || bottom)) return { w: tex.w, h: tex.h, ox: off.ox, oy: off.oy, f76: tex.f76 };
    const e = tex.f76 || { w: tex.w, h: tex.h, side: 0, top: 0, bottom: 0 };
    M.grown++;
    return { w: tex.w + side * 2, h: tex.h + top + bottom, ox: off.ox + side, oy: off.oy + top,
      f76: { w: e.w, h: e.h, side: e.side + side, top: e.top + top, bottom: e.bottom + bottom } };
  }

  // Record of each baked frame, so @s51/@s56 copies can share its pixels and anchor.
  const BAKES = new WeakMap();
  function emit(tex, A, L, out) {
    const r = Object.assign({}, tex, { w: L.w, h: L.h, d: out, f79: 3 });
    if (L.f76) r.f76 = L.f76;
    BAKES.set(r, { A, w: L.w, h: L.h, ox: L.ox, oy: L.oy, f76: L.f76, d: out });
    return r;
  }

  // fndS51/fndS56 derive copies from an already baked frame. Reuse its pixels, and carry the
  // f76 padding those writers drop (otherwise the copy is squashed and _offset misreads it).
  function copyOf(name, tex, A) {
    const at = name.lastIndexOf('@'), tag = name.slice(at + 1);
    if (!tex.f74) return null;
    if ((tag !== 's51' && tag !== 's56') || at <= name.indexOf('@')) return null;
    const up = name.slice(0, at);
    const desc = Object.getOwnPropertyDescriptor(T, up);
    const src = desc && desc.value;
    const B = src && BAKES.get(src);
    if (!B || B.A.W !== A.W || B.A.H !== A.H || src.d !== B.d || src.w !== B.w || src.h !== B.h) return null;
    if (B.A !== A && !B.f76) return null;
    const e = tex.f76, lw = e ? e.w : tex.w, lh = e ? e.h : tex.h;
    const opts = tag === 's56' ? [0, Math.max(8, Math.round(B.h * 0.10))] : [0];
    let extra = -1;
    if (B.f76) {
      if (e && lw === B.f76.w && e.side === B.f76.side && e.top === B.f76.top && e.bottom === B.f76.bottom && opts.indexOf(lh - B.f76.h) >= 0) extra = lh - B.f76.h;
    }
    if (extra < 0 && lw === B.w && opts.indexOf(lh - B.h) >= 0) extra = lh - B.h;
    if (extra < 0) return null;
    const out = new Uint32Array(B.w * (B.h + extra));
    const fresh = B.A === A;
    if (fresh) out.set(B.d, extra * B.w);
    let f76 = B.f76;
    if (f76 && extra) {
      // fndS56 scales v.h by (B.h + extra) / B.h.
      f76 = { w: f76.w, h: f76.h * (B.h + extra) / B.h, side: f76.side, top: f76.top, bottom: f76.bottom };
    }
    const r = emit(tex, A, { w: B.w, h: B.h + extra, ox: B.ox, oy: B.oy + extra, f76 }, out);
    if (!f76 && r.f76) delete r.f76;
    if (!fresh) {
      // Base was regraded since the parent was baked: rebake, but inside the parent's geometry.
      const keep = r.d;
      keep.set(B.d.subarray(0, B.w));
      return { redo: r, off: { ox: B.ox, oy: B.oy + extra, live: true } };
    }
    M.reused++;
    return r;
  }

  function topClear(tex) {
    const fw = tex.w, d = tex.d;
    for (let x = 0; x < fw; x++) if ((d[x] >>> 24) >= 16) return false;
    return true;
  }

  // ---- Build hand-authored rigid-part rig + local-color body-only inpaint (ZERO mirror cloning!) ----
  const RIGS = Object.create(null);
  function buildRig(spr, cfg, A) {
    if (RIGS[spr]) return RIGS[spr];
    if (spr === 's_uknight' && A.W === 136 && A.H === 216) { if (VK.seen) M.recoloured++; VK.seen = 1; return (RIGS[spr] = buildValcor(A)); }
    if (CUTS[spr] && RECIPES[spr]) {
      const again = replayRig(spr, cfg, A);
      if (again) { M.recoloured++; return (RIGS[spr] = again); }
    }
    const rig = buildRig0(spr, cfg, A);
    return CUTS[spr] ? (RIGS[spr] = refineRig(spr, cfg, A, rig, CUTS[spr])) : rig;
  }
  function buildRig0(spr, cfg, A) {
    const W = A.W, H = A.H, d = A.data;
    const lab = new Uint8Array(W * H); // 0 = torso/bg, 1..n = part index
    const partsOut = [];

    for (let pi = 0; pi < cfg.parts.length; pi++) {
      const pc = cfg.parts[pi];
      const polyPx = pc.poly.map(pt => [A.l + pt[0] * A.bw, A.top + pt[1] * A.bh]);
      const px = Math.round(A.l + pc.p[0] * A.bw);
      const py = Math.round(A.top + pc.p[1] * A.bh);
      const sx = Math.round(A.l + (pc.sh ? pc.sh[0] : pc.p[0]) * A.bw);
      const sy = Math.round(A.top + (pc.sh ? pc.sh[1] : pc.p[1]) * A.bh);

      const pix = [];
      let sumR = 0, sumG = 0, sumB = 0, cntCol = 0;
      let minX = W, maxX = -1, minY = H, maxY = -1;
      const colIdx = [];
      let qx0 = W, qx1 = -1, qy0 = H, qy1 = -1;
      for (const q of polyPx) { if (q[0] < qx0) qx0 = q[0]; if (q[0] > qx1) qx1 = q[0]; if (q[1] < qy0) qy0 = q[1]; if (q[1] > qy1) qy1 = q[1]; }
      const ya = Math.max(A.top, Math.floor(qy0) - 1), yz = Math.min(A.bot, Math.ceil(qy1) + 1), xa = Math.max(A.l, Math.floor(qx0) - 1), xz = Math.min(A.r, Math.ceil(qx1) + 1);
      for (let y = ya; y <= yz; y++) {
        const off = y * W;
        for (let x = xa; x <= xz; x++) {
          const idx = off + x;
          if ((d[idx] >>> 24) < 16 || lab[idx]) continue;
          if (pointInPoly(x, y, polyPx)) {
            lab[idx] = pi + 1;
            const c = d[idx];
            pix.push(x, y, c);
            if (x < minX) minX = x; if (x > maxX) maxX = x;
            if (y < minY) minY = y; if (y > maxY) maxY = y;
            if (x >= px - 14 && x <= px + 14 && y >= py - 14 && y <= py + 14 && Math.hypot(x - px, y - py) <= 14) {
              sumR += c & 255; sumG += (c >> 8) & 255; sumB += (c >> 16) & 255; cntCol++; colIdx.push(idx);
            }
          }
        }
      }
      // Drop tiny disconnected flecks/scraps inside polygon back to torso (keeps main weapon/arm 100% clean)
      if (pix.length > 0) {
        const pid = pi + 1;
        const vis = new Uint8Array(W * H);
        const comps = [];
        for (let i = 0; i < pix.length; i += 3) {
          const sx0 = pix[i], sy0 = pix[i + 1], sidx = sy0 * W + sx0;
          if (vis[sidx]) continue;
          const q = [sidx]; vis[sidx] = 1;
          for (let qi = 0; qi < q.length; qi++) {
            const cur = q[qi], cy = (cur / W) | 0, cx = cur - cy * W;
            const x1 = cx - 2 < A.l ? A.l : cx - 2, x2 = cx + 2 > A.r ? A.r : cx + 2, y2 = cy + 2 > A.bot ? A.bot : cy + 2;
            for (let ny = cy - 2 < A.top ? A.top : cy - 2; ny <= y2; ny++) {
              const ro = ny * W;
              for (let ni = ro + x1, ne = ro + x2; ni <= ne; ni++) if (lab[ni] === pid && !vis[ni]) { vis[ni] = 1; q.push(ni); }
            }
          }
          comps.push(q);
        }
        if (comps.length > 1) {
          comps.sort((a, b) => b.length - a.length);
          const keepMin = Math.max(28, Math.floor(comps[0].length * 0.28));
          const drop = new Uint8Array(W * H);
          for (let ci = 1; ci < comps.length; ci++) {
            if (comps[ci].length < keepMin) {
              for (const idx of comps[ci]) { lab[idx] = 0; drop[idx] = 1; }
            }
          }
          const npix = [];
          minX = W; maxX = -1; minY = H; maxY = -1;
          for (let i = 0; i < pix.length; i += 3) {
            const x = pix[i], y = pix[i + 1], c = pix[i + 2];
            if (drop[y * W + x]) continue;
            npix.push(x, y, c);
            if (x < minX) minX = x; if (x > maxX) maxX = x;
            if (y < minY) minY = y; if (y > maxY) maxY = y;
          }
          pix.length = 0;
          for (let i = 0; i < npix.length; i++) pix.push(npix[i]);
        }
      }
      const br = cntCol ? (sumR / cntCol) | 0 : 92;
      const bg = cntCol ? (sumG / cntCol) | 0 : 66;
      const bb = cntCol ? (sumB / cntCol) | 0 : 58;
      partsOut.push({
        side: pc.side, px, py, sx, sy, pix,
        minX, maxX, minY, maxY,
        col: [br, bg, bb], colIdx
      });
    }

    // Build torso buffer + LOCAL-COLOR INTERIOR-ONLY INPAINT (no mirror cloning!)
    const torso = new Uint32Array(W * H);
    for (let i = 0; i < W * H; i++) if (!lab[i]) torso[i] = d[i];

    const bnd = cfg.body || [0.24, 0.76, 0.14, 0.98];
    const bx0 = Math.round(A.l + bnd[0] * A.bw);
    const bx1 = Math.round(A.l + bnd[1] * A.bw);
    const by0 = Math.round(A.top + bnd[2] * A.bh);
    const by1 = Math.round(A.top + bnd[3] * A.bh);

    // For each row inside body bounds, compute surviving torso left/right span
    // and fill ONLY interior vacated pixels between surviving torso edges (or within body box adjacent to torso)
    for (let y = by0; y <= by1; y++) {
      const off = y * W;
      let sL = W, sR = -1;
      for (let x = bx0; x <= bx1; x++) {
        if ((torso[off + x] >>> 24) >= 16) {
          if (x < sL) sL = x;
          if (x > sR) sR = x;
        }
      }
      if (sR < sL) continue;
      for (let x = bx0; x <= bx1; x++) {
        const idx = off + x;
        if (!lab[idx]) continue; // not vacated
        // Only fill if inside the surviving torso span OR within 5px of surviving torso edge inside body box
        if (x < sL - 5 || x > sR + 5) continue;
        // Find nearest surviving torso pixel left & right on this row (within 18px)
        let cL = 0, dL = 99, cR = 0, dR = 99;
        for (let k = 1; k <= 18; k++) {
          if (x - k >= bx0 && (torso[off + x - k] >>> 24) >= 16) { cL = torso[off + x - k]; dL = k; break; }
        }
        for (let k = 1; k <= 18; k++) {
          if (x + k <= bx1 && (torso[off + x + k] >>> 24) >= 16) { cR = torso[off + x + k]; dR = k; break; }
        }
        let col = 0;
        if (cL && cR) {
          const t = dL / (dL + dR);
          const r = (((cL & 255) * (1 - t) + (cR & 255) * t) * 0.88) | 0;
          const g = ((((cL >> 8) & 255) * (1 - t) + ((cR >> 8) & 255) * t) * 0.88) | 0;
          const b = ((((cL >> 16) & 255) * (1 - t) + ((cR >> 16) & 255) * t) * 0.88) | 0;
          col = (255 << 24) | (b << 16) | (g << 8) | r;
        } else if (cL || cR) {
          const c = cL || cR;
          const dist = Math.min(dL, dR);
          if (dist <= 6) {
            const sh = 0.84 - dist * 0.03;
            const r = ((c & 255) * sh) | 0, g = (((c >> 8) & 255) * sh) | 0, b = (((c >> 16) & 255) * sh) | 0;
            col = (255 << 24) | (b << 16) | (g << 8) | r;
          }
        }
        if (col) torso[idx] = col;
      }
    }

    if (spr === 's_uknight') {
      // Replace vacated vertical sword slot over left leg with shaded pixels from his own crimson right leg (x=0.45..0.67)
      const lx0 = Math.round(A.l + 0.17 * A.bw), lx1 = Math.round(A.l + 0.42 * A.bw);
      const rx0 = Math.round(A.l + 0.45 * A.bw), rx1 = Math.round(A.l + 0.67 * A.bw);
      const ly0 = Math.round(A.top + 0.44 * A.bh), ly1 = Math.round(A.top + 0.99 * A.bh);
      for (let y = ly0; y <= ly1; y++) {
        const off = y * W;
        for (let x = lx0; x <= lx1; x++) {
          if (!lab[off + x]) continue;
          const t = (x - lx0) / Math.max(1, lx1 - lx0);
          const sx = Math.round(rx1 - t * (rx1 - rx0));
          if (sx >= 0 && sx < W && (torso[off + sx] >>> 24) >= 16) {
            const c = torso[off + sx];
            const r = ((c & 255) * 0.92) | 0, g = (((c >> 8) & 255) * 0.90) | 0, b = (((c >> 16) & 255) * 0.92) | 0;
            torso[off + x] = (255 << 24) | (b << 16) | (g << 8) | r;
          }
        }
      }
    }
    return (RIGS[spr] = { torso, parts: partsOut });
  }

  // ---- Refined cut masks (fndS81). The polygons in TARGETS stay as the reference for swing
  // amplitude, so poses and timing do not change. Coordinates are % of the alpha box.
  // shape: [x,y,x,y,...] polygon, or ['b',x0,y0,x1,y1,r0,r1] tapered shaft (half width in % of width).
  // m: per-part mask, f: body silhouette restored behind the part, c: [shape, axis] mirrored clone.
  const CUTS = {
    s_werewolf: {m: [[[-3,24,12,24,20,26,25,24,30,27,35,34,37.5,39,36.5,44.5,28,47,24,50,24,56,-3,58]],[[72,32,77,28,85,26,104,30,104,74,89,74,88,66,84,64,81,59,80.5,57,78.5,55,77.5,56,77.5,59,73,59,70,56.5,70.3,51,72.5,48.3,76,47,80.5,43.5,81,39,78,35]]],f: [[25,24,33,22,38,39,35,38,30,34,26,31],[72,32,80,27,82,30,79,34,75,34],[70,48,74,47,76,52,78,58,74,59,70,57]]},
    s_fzombie: {m: [[[-4,30,4,28,8,17,20,13,27,11,31,15,31.5,22,30,23.5,21,26,20,38,19,48,12,52,-4,53]],[[62.5,22,66,16,72,15,104,25,104,68,74,68,74,50,68,42,63,36,62.5,31]]],f: [[25,13,31,12,32,23,28.5,23.5,26,19],[62,20,66,17,67,20,67.5,25,65.5,29,63,31]]},
    s_azombie: {m: [[['b',1,85,26,54,4.6,4.2],[17,46,23,47,24.5,40,26,34,29,28,32,23,37.5,19,39,26,40,33,40.5,40,38.5,47,35.5,52,34,55,36.5,58.5,34.5,60.5,29,57,25,58]]],f: [[37,19,42,19,43,40,41,50,37,56,36,62,32,62,34,52,36.5,44,37.5,34,37,26]]},
    s_colossus: {m: [[[-4,9,33,9,32,14,29.5,20,28.5,30,27,40,27,44,25,55,24.5,60,26,65,25,70,20,78,18,84,-4,86]],[[67,9,104,9,104,86,80,85,77,80,76.3,73,74.5,68,75,61,76,58,74,50,73,42,72,30,71,20,68.5,14]]],f: [[26,15,33,13,30,38,27,38,26.5,28],[74,15,68,13,70,38,73,38,74,28]]},
    s_uknight: {m: [[[23.5,31.5,28,30.5,33,31.5,38.5,32.5,42,34,42,38,39,39,44,38.5,45,41,44,43.5,41,45,37.5,47.5,37,55,37,70,36.8,85,36.3,92,35.5,96,46,95.5,45,97,36,100.5,16,100.5,15.5,97.5,23,96.5,22.5,92,22,60,22,50,21,46,16,46.5,13,44,12,40.5,15,37.5,18,39,23,38.5]]],f: [[21,30,46,30,46,60,41,70,39,84,37,96,10,97,3,95,4,92,10,87,14,83,14,70,16,55,19,47,21,44]],c: [[[0,86,60,86,60,102,0,102],0,50,1],[[0,47,50,47,50,86,0,86],47]],g: [19,43,42,43,42,100,16,100,16,94,17,86,20,80,20,60]},
    s_gladiator: {m: [[[-3,3,26,8,25,26,21,30,27,40,27,33,30,27,33,24,38,27,38,36,36,41,32,45,28,49,28.5,55,29.5,60,24,62,20,54,13,48,12,36,-3,30]]],f: [[33,26,41,26,40,45,33,50,30,56,29,60,27,58,30,48,32,42,32,34]]},
    s_lich: {m: [[[-3,-3,30,-3,30,20,21,24,20.5,31,22.5,33.5,25,33.5,28,33,31,36,30,41,27,43.5,22,42,13,40,-3,32],['b',16.8,28,28.2,80,1.5,1.5],[25,73,29.5,73,31,79,29,82,26.5,81]]],f: [[27,33,33,33,33,85,26,85,23,70,20,58,22,46]]},
    s_m13bastion: {m: [[[-3,3,27,3,26,22,21,28,24,36,29,32,32,28,37,30,38,38,34,44,29,47,30,56,27.5,57,22,48,14,46,13,34,-3,28]]],f: [[31,28,40,28,40,45,33,52,29,59,26,58,29,50,30,42]]},
    s_m13leaper: {m: [[[-4,26,26,26,27,19,32,17,37,20,37,30,36,38,30,50,24,60,25,80,18,92,-4,92]],[[64,20,68,16,74,16,104,40,104,90,90,90,85,89,84,80,77,81,76,70,80,60,76,50,70,41,66,36,65,28]]],f: [[31,18,38,18,38,32,34,32,32,26],[65,20,68,18,70,26,68,34,66,33]]},
    s_m15ferrum: {m: [[[-3,1,32,1,32,24,26,29,27,30,31,30,34,33,33,38,29,39,31.5,46,29,47.5,26,44,20,36,16,30,-3,28]]],f: [[31,30,36,30,35,48,28,48,31,40]]},
    s_m20forgefather: {m: [[[-3,40,16,38,23,44,27,38,29,32,33,27,35,24,39.5,26,40.5,34,40.5,41,39,47,54,44,55,47.5,40,53.5,35,56,32,58,31,76,-3,76]]],f: [[37,26,42,25,56,44,56,52,40,60,37,60,38,50,37.5,38]]},
    s_m20lanista: {m: [[[72,-3,104,-3,104,26,90,28,84,50,80,80,72,97,70,96,69,94,70.5,86,74,60,77,51,71,48,65,45,62.5,40,66,33,73,36,80,41,81,26,72,22],['b',86,22,70.3,95,2.2,2.2]]],f: [[60,33,67,33,68,42,66,44,62,42]]},
    s_royalguard: {m: [[[-3,-3,24,-3,23,38,22,44,25,46,29,44,34,45,34,50,28,53,26,57,10,58,-3,58],['b',17,42,33.5,90.5,2.3,2.3],['b',15,36,22,52,2.6,2.6]]],f: [[29,43,38,43,38,92,32,93,28,90,24,82,24,72,27,62,28,54]]},
    s_m20soulwright: {m: [[[-3,18,22,18,22,27,26,30,29,27,33,28,33,36,29,43,22,47,20,56,15,55,15,45,-3,45]]],f: [[29,27,36,26,34,48,26,58,22,58,23,48,25,38]]},
    s_m39abbess: {m: [[[-3,-3,32,-3,32,22,22,26,22,34,28,35,31,38,30,43,26,45,22,45,10,45,8,30,-3,28],['b',17,22,20,90,2.6,2.6]]],f: [[27,33,33,30,33,95,22,96,20,80,19,62,20,48,23,41]]},
    s_m13butcher: {m: [[[-4,24,26,22,31,24,33,32,31.5,42,28.5,50,28,57,23,60,24,66,22,70,9,88,-4,88]],[[80,21,92,24,104,30,104,93,79.5,93,80.5,83,84,82,85.5,84,85.5,71,80.5,73,78,74,59,88.5,56.5,88.5,52.5,71,61,66,71.5,57.5,71.5,50.5,75,47,75.5,39,72,31,72,26]]],f: [[78,26,81,38,80.5,56,80,72,78.5,79,74,83,68,86,64,80,50,84,52,70,60,60,68,40,70,26],[30,26,34,26,31,45,28,45]],c: [[[50,24,90,24,90,100,50,100],52]]},
    s_m14houndmaster: {m: [[[-4,102,-4,88,5,60,14,55,17,45,21,36,27,29,32,32,32,42,29,50,28,57,24,60,18,66,17,85,19,96,19,102]]],f: [[29,32,34,32,32,60,26,62,26,50,27,40]]},
    s_m14knell: {m: [[['b',26,58,17,72,2.6,2.6],[-4,74,14,68,19,70,22,75,22,92,-4,93],[18,55,21,52,26,51,28,55,28.5,62,25,63,20,61],[20,54,22,47,26,40,30,38,33,42,31,50,29,57,27,62]]],f: [[30,39,36,39,34,64,27,64,27,52]]},
    s_m14penance: {m: [[[-4,78,10,76,11,60,19,52,20,46,24,35,30,29,36,28,39,34,38,42,35,50,33,56,28,59,21,66,21,76,26.5,80,28,88,23,96,-4,96]]],f: [[34,32,42,32,40,48,36,60,32,62,31,52,33,42]]},
    s_m20abbot: {m: [[[-4,30,8,30,20,28,22,21,30,21,34,27,38,29,41,33,40,40,37,46,35,50,30,52,30.5,78,-4,78]]],f: [[38,30,44,30,42,50,36,58,34,48,35,40]]},
    s_m20ashherald: {m: [[[-4,30,8,30,20,34,26,34,32,32,35,35,34,40,29,42,24,44,25,47,31,52,30,54,23,50,20,82,-4,82],['b',22,42,31,53,1.2,1.2]]],f: [[32,32,38,33,36,56,29,56,31,45]]},
    s_m20assembler: {m: [[[-4,28,18,22,25,20,29,27,30,38,30,48,26,60,27.5,75,22,84,0,86,-4,86]],[[70,20,74,18,104,30,104,86,78,82,70,74,68.5,63,72,58,75,50,72.5,42,74,34,70,30]]],f: [[26,22,31,20,31,30,28,30],[73,20,69,20,70,30]]},
    s_m20boghag: {m: [[[-4,-3,28,-3,27,22,21,28,21,37,26,40,29,44,28,47,22,48,24,70,29,95,26,99,12,99,14,80,-4,40],['b',11,10,26.5,96,5,5],[14,85,28,86,30,99,12,99]]],f: [[26,41,33,40,33,98,27.5,98,27,85,26,70,25,55]]},
    s_m20captain: {m: [[[-4,-3,30,-3,30,24,23,30,25.5,42,30,44,35,40,37,44,34,48,28,50,19,50,18,40,-4,40],['b',13.5,6,37.3,89.5,2.1,2.1]]],f: [[30,58,36,50,40,45,40,92,32,92,27,70,25,64]]},
    s_m20champion: {m: [[['b',-1,85,25,55,4,3.6],[18,51,24,52,25,49,27,42,30,36,35,36,37,41,33,49,30,55,30,62,26,62,23,58,19,55]]],f: [[33,36,40,36,36,52,32,60,29,62,30,52]]},
    s_m20debtreaper: {m: [[[-4,-3,27,-3,31,5,29,12,28,18,30,22,34,25,34,30,32,33,30,40,20,38,16,22,12,36,-4,36],['b',22,8,42,62,1.8,1.8]]],f: [[34,28,40,30,46,64,40,66,32,45,32,34]]},
    s_m20horologist: {m: [[[-4,95,-4,80,14,52,24,40,29,32,32,24,37,24,37,32,33,42,28,52,28,56,22,64,12,82,4,95]],[[69,19,75,20,80,24,104,80,104,96,96,94,88,70,80,60,76,54,73,44,71,40,68,38,66,30]]],f: [[34,26,39,26,36,42,31,52,28,56,30,40],[66,24,62,26,66,38,70,42,71,36]]},
    s_m20osssaint: {m: [[[-4,32,14,32,24,36,30,34,34,34,35,40,32,42,28,41,29,50,34,54,32,55,27,50,22,45,20,60,20,76,-4,76],['b',24,40,32,54,1.2,1.2],[29,34,30,28,35,26,37,31,36,39,33,42]]],f: [[31,34,38,34,37,56,32,56,32,45]]},
    s_m20roofer: {m: [[[-4,66,10,65,13,58,16,44,21,36,26,32,32,34,35,42,35,48,31,56,31,64,28,70,22,72,25,78,20,91,-4,91]]],f: [[33,38,40,38,38,72,31,72,31.5,60,32.5,50]]},
    s_m20spire: {m: [[[-4,-3,31,-3,30,30,25,38,27,40,32,41,35,37,39,38,40,43,35,47,32,48,38,60,35,61,25,48,14,40,-4,36],['b',20,30,36.5,60,2.2,2.2]]],f: [[36,40,42,40,41,62,36,62,37,52]]}
  };
  const rgb = (r, g, b) => ((255 << 24) | (Math.max(0, Math.min(255, b | 0)) << 16) | (Math.max(0, Math.min(255, g | 0)) << 8) | Math.max(0, Math.min(255, r | 0))) >>> 0;
  function shapeTest(A, sh) {
    if (sh[0] === 'b') {
      const x0 = A.l + sh[1] / 100 * A.bw, y0 = A.top + sh[2] / 100 * A.bh, x1 = A.l + sh[3] / 100 * A.bw, y1 = A.top + sh[4] / 100 * A.bh;
      const r0 = Math.max(1.2, sh[5] / 100 * A.bw), r1 = Math.max(1.2, sh[6] / 100 * A.bw), vx = x1 - x0, vy = y1 - y0, L2 = vx * vx + vy * vy || 1;
      return (x, y) => { const t = ((x - x0) * vx + (y - y0) * vy) / L2; if (t < 0 || t > 1) return false; const r = r0 + (r1 - r0) * t, ex = x - x0 - vx * t, ey = y - y0 - vy * t; return ex * ex + ey * ey <= r * r; };
    }
    const poly = []; for (let i = 0; i < sh.length; i += 2) poly.push([A.l + sh[i] / 100 * A.bw, A.top + sh[i + 1] / 100 * A.bh]);
    let lo = 1e9, hi = -1e9; for (const p of poly) { if (p[1] < lo) lo = p[1]; if (p[1] > hi) hi = p[1]; }
    return (x, y) => y >= lo && y <= hi && pointInPoly(x + 0.5, y + 0.5, poly);
  }
  // 8-connected components of the pixels where has(i) holds, largest first.
  function islands(W, H, has, gap) {
    const seen = new Uint8Array(W * H), out = [], g = gap || 1;
    for (let s = 0; s < W * H; s++) {
      if (seen[s] || !has(s)) continue;
      const q = [s]; seen[s] = 1;
      for (let qi = 0; qi < q.length; qi++) {
        const c = q[qi], cx = c % W, cy = (c / W) | 0;
        for (let y = Math.max(0, cy - g); y <= Math.min(H - 1, cy + g); y++) for (let x = Math.max(0, cx - g); x <= Math.min(W - 1, cx + g); x++) {
          const n = y * W + x; if (!seen[n] && has(n)) { seen[n] = 1; q.push(n); }
        }
      }
      out.push(q);
    }
    return out.sort((a, b) => b.length - a.length);
  }
  function refineRig(spr, cfg, A, rig, cut) {
    const W = A.W, H = A.H, d = A.data, N = W * H, op = i => (d[i] >>> 24) >= 16;
    const lab = new Uint8Array(N);
    const tests = cut.m.map(list => list.map(s => shapeTest(A, s)));
    const glow = cut.g ? shapeTest(A, cut.g) : null, flame = new Uint8Array(glow ? N : 0);
    const ftests = (cut.f || []).map(s => shapeTest(A, s));
    const inFill = i => { const x = i % W, y = (i / W) | 0; for (const t of ftests) if (t(x, y)) return true; return false; };
    for (let y = A.top; y <= A.bot; y++) for (let x = A.l; x <= A.r; x++) {
      const i = y * W + x; if (!op(i)) continue;
      for (let p = 0; p < tests.length; p++) if (tests[p].some(t => t(x, y))) { lab[i] = p + 1; break; }
      if (glow && !lab[i] && glow(x, y)) { // spectral flames hugging the blade
        const c = d[i], r = c & 255, g = (c >> 8) & 255, b = (c >> 16) & 255, y0 = (y - A.top) / A.bh, x0 = (x - A.l) / A.bw;
        if ((g > r + 12 && g >= b - 10) || (y0 > 0.955 && x0 > 0.2 && r > 90 && r > g * 2.2 && r > b * 1.8)) lab[i] = 11;
      }
    }
    const nbr = (i, r, fn) => { const cx = i % W, cy = (i / W) | 0; for (let y = Math.max(0, cy - r); y <= Math.min(H - 1, cy + r); y++) for (let x = Math.max(0, cx - r); x <= Math.min(W - 1, cx + r); x++) { const v = fn(y * W + x); if (v) return v; } return 0; };
    if (glow) { // flames travel with the blade even where a pixel or two separates them
      const fl = []; for (let i = 0; i < N; i++) if (lab[i] === 11) fl.push(i);
      for (const i of fl) flame[i] = 1;
      for (const i of fl) lab[i] = 1;
    }
    // Separate specks in the source art (e.g. a blood drip under a claw) are not left floating.
    const orig = islands(W, H, op), solo = new Uint8Array(N);
    for (let k = 1; k < orig.length; k++) for (const i of orig[k]) solo[i] = 1;
    // Body scraps severed by the cut: tiny ones go, sizeable leftovers travel with the limb.
    const tiny = Math.max(6, Math.round(A.bw * A.bh * 0.0008)), limit = (orig[0] ? orig[0].length : 0) * 0.12;
    for (let k = 1; k < orig.length; k++) if (orig[k].length <= 30) for (const i of orig[k]) lab[i] = 10;
    const body = islands(W, H, i => op(i) && !lab[i]);
    for (let k = 1; k < body.length; k++) {
      const q = body[k]; if (q.length > limit) continue;
      if (solo[q[0]]) { if (q.length <= 30) for (const i of q) lab[i] = 10; continue; }
      let p = 0; for (const i of q) { p = nbr(i, 1, n => lab[n] && lab[n] < 9 ? lab[n] : 0); if (p) break; }
      if (!p) continue;
      if (glow) { if (q.every(i => glow(i % W, (i / W) | 0) || inFill(i))) for (const i of q) lab[i] = 10; continue; }
      const v = q.length <= tiny ? 10 : p;
      for (const i of q) lab[i] = inFill(i) && v === 10 ? p : v;
    }
    // Each part is one connected piece.
    const drop = new Uint8Array(N);
    for (let p = 1; p <= rig.parts.length; p++) {
      const cs = islands(W, H, i => lab[i] === p && !solo[i], glow ? 4 : 1);
      for (let k = 1; k < cs.length; k++) {
        const q = cs[k];
        // Keep a piece only if it nearly touches the main one (thin chains); otherwise return it to the body when attached there.
        let near = false;
        if (q.length > tiny) { const mine = new Set(cs[0]); for (let j = 0; j < q.length && !near; j += 2) near = !!nbr(q[j], 3, n => mine.has(n)); }
        if (near && q.length > cs[0].length * 0.08) continue;
        for (const i of q) drop[i] = 1;
      }
    }
    const parts = rig.parts.map(pt => ({ side: pt.side, px: pt.px, py: pt.py, sx: pt.sx, sy: pt.sy, col: pt.col, fit: [pt.minX, pt.minY, pt.maxX, pt.maxY], pix: [], minX: W, maxX: -1, minY: H, maxY: -1 }));
    for (let i = 0; i < N; i++) {
      if (!lab[i] || lab[i] > 9 || drop[i]) continue;
      const pt = parts[lab[i] - 1], x = i % W, y = (i / W) | 0;
      pt.pix.push(x, y, d[i]);
      if (x < pt.minX) pt.minX = x; if (x > pt.maxX) pt.maxX = x; if (y < pt.minY) pt.minY = y; if (y > pt.maxY) pt.maxY = y;
    }
    // Joint on the limb nearest the pivot, so the shoulder bridge always meets it.
    for (const pt of parts) {
      let best = 1e9, jx = pt.px, jy = pt.py;
      const grid = new Uint8Array(N); for (let i = 0; i < pt.pix.length; i += 3) grid[pt.pix[i + 1] * W + pt.pix[i]] = 1;
      for (let i = 0; i < pt.pix.length; i += 3) {
        const x = pt.pix[i], y = pt.pix[i + 1]; if (x < 2 || y < 2 || x > W - 3 || y > H - 3) continue;
        const o = y * W + x; if (!(grid[o - 2] && grid[o + 2] && grid[o - 2 * W] && grid[o + 2 * W])) continue;
        const e = (x - pt.px) * (x - pt.px) + (y - pt.py) * (y - pt.py); if (e < best) { best = e; jx = x; jy = y; }
      }
      pt.jx = jx; pt.jy = jy;
    }
    const torso = new Uint32Array(N), keep = new Uint8Array(N);
    for (let i = 0; i < N; i++) if (!lab[i] || (drop[i] && !inFill(i))) { torso[i] = d[i]; keep[i] = 1; }
    const tb = islands(W, H, i => (torso[i] >>> 24) >= 16);
    for (let k = 1; k < tb.length; k++) if (!solo[tb[k][0]] && tb[k].length <= limit) for (const i of tb[k]) { torso[i] = 0; keep[i] = 0; if (!lab[i]) lab[i] = 10; }
    // Which vacated pixels show body behind them.
    const fill = new Uint8Array(N);
    for (let i = 0; i < N; i++) if (lab[i] && inFill(i)) fill[i] = 1;
    for (let p = 0; p < rig.parts.length; p++) { // socket under the shoulder bridge
      const pt = parts[p], R = Math.max(4, Math.min(8, A.bw * 0.06));
      for (let y = Math.max(0, pt.sy - R | 0); y <= Math.min(H - 1, pt.sy + R); y++) for (let x = Math.max(0, pt.sx - R | 0); x <= Math.min(W - 1, pt.sx + R); x++) {
        const i = y * W + x; if (lab[i] && !drop[i] && Math.hypot(x - pt.sx, y - pt.sy) <= R) fill[i] = fill[i] || 2;
      }
    }
    const solid = i => (torso[i] >>> 24) >= 16 || fill[i] === 1;
    // Socket fill only where it stays inside the body's span.
    for (let i = 0; i < N; i++) if (fill[i] === 2) {
      const x = i % W, y = (i / W) | 0, R = 8; let hits = 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let k = 1; k <= R; k++) { const a = x + dx * k, b = y + dy * k; if (a < 0 || b < 0 || a >= W || b >= H) break; if (solid(b * W + a)) { hits++; break; } }
      fill[i] = hits >= 2 ? 3 : 0;
    }
    // Close enclosed gaps left by the cut.
    const outside = new Uint8Array(N), st = [];
    const push = i => { if (!outside[i] && !((torso[i] >>> 24) >= 16) && !fill[i]) { outside[i] = 1; st.push(i); } };
    for (let x = 0; x < W; x++) { push(x); push((H - 1) * W + x); } for (let y = 0; y < H; y++) { push(y * W); push(y * W + W - 1); }
    while (st.length) { const i = st.pop(), x = i % W; if (x > 0) push(i - 1); if (x < W - 1) push(i + 1); if (i >= W) push(i - W); if (i < N - W) push(i + W); }
    for (const q of islands(W, H, i => !outside[i] && !fill[i] && (torso[i] >>> 24) < 16 && op(i))) if (q.length < N * 0.03) for (const i of q) fill[i] = 1;
    const known = new Uint8Array(N); for (let i = 0; i < N; i++) known[i] = (torso[i] >>> 24) >= 200 ? 1 : 0;
    const ops = [], gone = [];
    // Optional mirrored clone (used for uknight's hidden leg, taken from his visible one).
    for (const [shp, axis, shift, open] of (cut.c || [])) {
      const t = shapeTest(A, shp), ax = A.l + axis / 100 * A.bw;
      for (let i = 0; i < N; i++) {
        if (!fill[i]) continue; const x = i % W, y = (i / W) | 0; if (!t(x, y)) continue;
        const sx = Math.round(shift ? x + shift / 100 * A.bw : 2 * ax - x), s = y * W + sx;
        if (sx >= 0 && sx < W && known[s]) { ops.push([0, i, s]); const c = d[s]; torso[i] = rgb((c & 255) * 0.9, ((c >> 8) & 255) * 0.9, ((c >> 16) & 255) * 0.9); fill[i] = 0; } else if (open) fill[i] = 0;
      }
    }
    // Patch fill: each chunk copies real texture from the nearby body offset that best matches its rim.
    const tiles = new Map(), TS = 10;
    for (let i = 0; i < N; i++) if (fill[i]) { const k = (((i / W) | 0) / TS | 0) * 1000 + ((i % W) / TS | 0); let a = tiles.get(k); if (!a) tiles.set(k, a = []); a.push(i); }
    const avail = new Uint8Array(N); for (let i = 0; i < N; i++) avail[i] = (torso[i] >>> 24) >= 200 ? 1 : 0;
    const dirs = []; for (const r of [4, 7, 10, 14, 19, 25, 32]) for (let a = 0; a < 12; a++) { const dx = Math.round(Math.cos(a * Math.PI / 6) * r), dy = Math.round(Math.sin(a * Math.PI / 6) * r); dirs.push([dx, dy, r]); }
    let todo = [...tiles.values()];
    const diffs = (a, b) => Math.abs((a & 255) - (b & 255)) + Math.abs(((a >> 8) & 255) - ((b >> 8) & 255)) + Math.abs(((a >> 16) & 255) - ((b >> 16) & 255));
    for (let pass = 0; pass < 12 && todo.length; pass++) {
      const rest = [];
      for (const q of todo) {
        const rim = []; let cr = 0, cg = 0, cb = 0;
        for (const i of q) for (const n of [i - 1, i + 1, i - W, i + W]) if (n >= 0 && n < N && avail[n]) { rim.push(n); const c = torso[n]; cr += c & 255; cg += (c >> 8) & 255; cb += (c >> 16) & 255; }
        if (rim.length < (pass < 4 ? 3 : 1)) { if (pass < 11) rest.push(q); continue; }
        cr /= rim.length; cg /= rim.length; cb /= rim.length; const mean = rgb(cr, cg, cb);
        let best = 1e18, bx = 0, by = 0; const stepR = Math.max(1, rim.length >> 4), stepQ = Math.max(1, q.length >> 4);
        for (const [dx, dy, r] of dirs) {
          let cost = r * 1.2, miss = 0, cnt = 0; const off = dx + dy * W;
          for (let j = 0; j < q.length; j += stepQ) { const i = q[j], x = (i % W) + dx, s = i + off; cnt++; if (x < 0 || x >= W || s < 0 || s >= N || !avail[s]) { miss++; cost += 400; } else cost += diffs(torso[s], mean) * 0.5 + (known[s] ? 0 : 25); if (cost >= best) break; }
          if (miss > cnt * 0.25 || cost >= best) continue;
          for (let j = 0; j < rim.length; j += stepR) { const i = rim[j], x = (i % W) + dx, s = i + off; cost += (x < 0 || x >= W || s < 0 || s >= N || !avail[s]) ? 200 : diffs(torso[s], torso[i]); if (cost >= best) break; }
          if (cost < best) { best = cost; bx = dx; by = dy; }
        }
        if (best >= 1e18) { rest.push(q); continue; }
        const off = bx + by * W, pairs = []; ops.push([1, Int32Array.from(rim), pairs]);
        for (const i of q) {
          const x = (i % W) + bx, s = i + off; if (x < 0 || x >= W || s < 0 || s >= N || !avail[s]) continue;
          pairs.push(i, s);
          const c = torso[s]; // pull gently toward the rim's tone
          torso[i] = rgb(((c & 255) * 0.85 + cr * 0.15) * 0.93, (((c >> 8) & 255) * 0.85 + cg * 0.15) * 0.93, (((c >> 16) & 255) * 0.85 + cb * 0.15) * 0.93);
        }
        for (const i of q) if ((torso[i] >>> 24) >= 200) avail[i] = 1;
      }
      todo = rest;
    }
    // Any leftovers: grow inward with a sampled neighbour.
    let left = []; for (let i = 0; i < N; i++) if (fill[i] && !avail[i]) left.push(i);
    for (let it = 0; it < 200 && left.length; it++) {
      const set = [], nx = [];
      for (const i of left) {
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
          const n = i + dx + dy * W; if (n < 0 || n >= N || !avail[n]) continue;
          const k = 2 + ((i * 7 + it) % 5), f = i + (dx + dy * W) * k, fx = (i % W) + dx * k;
          const sf = (f >= 0 && f < N && fx >= 0 && fx < W && avail[f]) ? f : n, c = torso[sf]; ops.push([2, i, sf]);
          set.push(i, rgb((c & 255) * 0.95, ((c >> 8) & 255) * 0.95, ((c >> 16) & 255) * 0.95)); break;
        }
        if (set[set.length - 2] !== i) nx.push(i);
      }
      if (!set.length) break;
      for (let j = 0; j < set.length; j += 2) { torso[set[j]] = set[j + 1]; avail[set[j]] = 1; }
      left = nx;
    }
    const fin = islands(W, H, i => (torso[i] >>> 24) >= 16);
    for (let k = 1; k < fin.length; k++) if (!solo[fin[k][0]] && (fin[k].length <= (glow ? tiny * 6 : limit))) for (const i of fin[k]) { torso[i] = 0; gone.push(i); }
    // Bridge root must sit on the body.
    const swIdx = [];
    for (const pt of parts) {
      let best = 1e9, rx = pt.sx, ry = pt.sy;
      for (let y = Math.max(3, pt.sy - 24); y <= Math.min(H - 4, pt.sy + 24); y++) for (let x = Math.max(3, pt.sx - 24); x <= Math.min(W - 4, pt.sx + 24); x++) {
        const o = y * W + x; if (!(avail[o] && avail[o - 3] && avail[o + 3] && avail[o - 3 * W] && avail[o + 3 * W])) continue;
        const e = (x - pt.sx) ** 2 + (y - pt.sy) ** 2; if (e < best) { best = e; rx = x; ry = y; }
      }
      pt.rx = rx; pt.ry = ry;
      // 6x6 swatch of the limb's own texture near the joint, used to texture the shoulder bridge.
      const g8 = new Uint32Array(N); for (let i = 0; i < pt.pix.length; i += 3) g8[pt.pix[i + 1] * W + pt.pix[i]] = pt.pix[i + 2];
      let bs = -1e9, ox6 = -1, oy6 = -1;
      for (let y = Math.max(0, Math.round(pt.jy) - 12); y <= Math.min(H - 6, pt.jy + 8); y++) for (let x = Math.max(0, Math.round(pt.jx) - 12); x <= Math.min(W - 6, pt.jx + 8); x++) {
        let n = 0; for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) if ((g8[(y + j) * W + x + i] >>> 24) >= 240) n++;
        if (n < 24) continue;
        const sc = n * 2 - Math.hypot(x + 3 - pt.jx, y + 3 - pt.jy); if (sc > bs) { bs = sc; ox6 = x; oy6 = y; }
      }
      swIdx.push(null);
      if (ox6 >= 0) {
        const si = new Int32Array(36); for (let k = 0; k < 36; k++) si[k] = (g8[(oy6 + ((k / 6) | 0)) * W + ox6 + (k % 6)] >>> 24) >= 240 ? (oy6 + ((k / 6) | 0)) * W + ox6 + (k % 6) : -1;
        swIdx[swIdx.length - 1] = si;
        pt.sw = swatch(d, si, pt.col);
      }
    }
    const tinyOut = Math.max(5, Math.round(A.bw * A.bh * 0.0006));
    // Remember where every rig pixel comes from, so a recolour of the base need not redo the search.
    const mask = new Uint8Array(N); for (let i = 0; i < N; i++) mask[i] = d[i] >>> 24;
    for (const o of ops) if (o[0] === 1) o[2] = Int32Array.from(o[2]);
    RECIPES[spr] = { W, H, mask, keep, ops, gone: Int32Array.from(gone), ink: new Int32Array(0), tiny: tinyOut,
      parts: parts.map((pt, p) => {
        const idx = new Int32Array(pt.pix.length / 3); for (let k = 0; k < idx.length; k++) idx[k] = pt.pix[k * 3 + 1] * W + pt.pix[k * 3];
        const geo = { side: pt.side, px: pt.px, py: pt.py, sx: pt.sx, sy: pt.sy, fit: pt.fit, jx: pt.jx, jy: pt.jy, rx: pt.rx, ry: pt.ry };
        const r = { idx, colIdx: Int32Array.from(rig.parts[p].colIdx), si: swIdx[p], geo }; return r;
      }) };
    return { torso, parts, cut: 1, tiny: tinyOut };
  }
  function swatch(d, si, rc) {
    let r = 0, g = 0, b = 0, n = 0; const sw = new Uint32Array(36), sw2 = new Uint32Array(36);
    for (let k = 0; k < 36; k++) if (si[k] >= 0) { const c = d[si[k]]; sw[k] = c; r += c & 255; g += (c >> 8) & 255; b += (c >> 16) & 255; n++; }
    r /= n; g /= n; b /= n;
    const mix = (v, m, o) => ((v - m) * 0.75 + (m * 0.6 + o * 0.4)), first = sw.find(v => v >>> 24);
    for (let k = 0; k < 36; k++) {
      const c = sw[k] || sw[((k + 7) % 36)] || first;
      const R = Math.max(0, Math.min(255, mix(c & 255, r, rc[0]))), G = Math.max(0, Math.min(255, mix((c >> 8) & 255, g, rc[1]))), B = Math.max(0, Math.min(255, mix((c >> 16) & 255, b, rc[2])));
      sw2[k] = (Math.round(B) << 16) |  (Math.round(G) << 8) | Math.round(R);
    }
    return sw2;
  }
  // Geometry of each rig survives restaling of its colours (fndS38 regrade, m53 outline on first draw).
  const RECIPES = Object.create(null);
  const alphaClass = a => a < 16 ? 0 : a < 200 ? 1 : a < 240 ? 2 : 3;
  // Accepts the same silhouette, or that silhouette with only a thin outline added around it.
  function fitRecipe(G, A) {
    const W = G.W, H = G.H, N = W * H, m = G.mask, d = A.data;
    if (W !== A.W || H !== A.H) return null;
    let add = null;
    for (let i = 0; i < N; i++) {
      const a = d[i] >>> 24, o = m[i];
      if (a === o || alphaClass(a) === alphaClass(o)) continue;
      if (o >= 16) return null;
      (add || (add = [])).push(i);
    }
    if (!add) return G;
    // owner: 1..9 limb, BODY torso, WAIT new outline pixel, 0 dropped by the original cut.
    const own = new Uint8Array(N), BODY = 99, WAIT = 100;
    let solid = 0;
    for (let i = 0; i < N; i++) if (m[i] >= 16) { solid++; if (G.keep[i]) own[i] = BODY; }
    if (add.length > solid * 0.6) return null;
    for (const o of G.ops) { if (o[0] === 1) { for (let k = 0; k < o[2].length; k += 2) own[o[2][k]] = BODY; } else own[o[1]] = BODY; }
    for (const i of G.gone) own[i] = 0;
    for (const i of G.ink) own[i] = BODY;
    G.parts.forEach((q, p) => { for (const i of q.idx) own[i] = p + 1; });
    const extra = G.parts.map(() => []), ink = Array.from(G.ink), mask = new Uint8Array(m), keep = new Uint8Array(G.keep);
    for (const i of add) { mask[i] = d[i] >>> 24; keep[i] = 0; own[i] = WAIT; }
    let open = add;
    // Each new outline pixel travels with whatever it touches, so no outline is left floating.
    for (let ring = 0; ring < 3 && open.length; ring++) {
      const rest = [], done = [];
      for (const i of open) {
        const x = i % W, y = (i / W) | 0; let body = 0, limb = 0, nl = 0, hit = false;
        for (let pass = 0; pass < 2 && !hit; pass++) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          if ((!dx && !dy) || ((dx && dy ? 1 : 0) !== pass)) continue;
          const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
          const j = Y * W + X, v = own[j]; if (mask[j] < 16 || v === WAIT) continue;
          hit = true;
          if (v === BODY) body++; else if (v) { if (!limb) limb = v; if (v === limb) nl++; }
        }
        if (!hit) { rest.push(i); continue; }
        done.push(i, limb && nl >= body ? limb : body ? BODY : 0);
      }
      for (let k = 0; k < done.length; k += 2) { const i = done[k], v = done[k + 1]; own[i] = v; if (v === BODY) ink.push(i); else if (v) extra[v - 1].push(i); }
      open = rest;
    }
    if (open.length) return null;
    return Object.assign({}, G, { mask, keep, ink: Int32Array.from(ink), parts: G.parts.map((q, p) => extra[p].length
      ? Object.assign({}, q, { idx: Int32Array.from(Array.from(q.idx).concat(extra[p])).sort() }) : q) });
  }
  // Same pivots, colour samples and reference boxes as buildRig0, without its lists.
  function refParts(cfg, A) {
    const W = A.W, H = A.H, N = W * H, d = A.data, lab = new Uint8Array(N), vis = new Uint8Array(N), q = new Int32Array(N), comp = new Int32Array(N), res = [];
    for (let p = 0; p < cfg.parts.length; p++) {
      const pc = cfg.parts[p], pid = p + 1, poly = pc.poly.map(pt => [A.l + pt[0] * A.bw, A.top + pt[1] * A.bh]);
      const px = Math.round(A.l + pc.p[0] * A.bw), py = Math.round(A.top + pc.p[1] * A.bh);
      const sx = Math.round(A.l + (pc.sh ? pc.sh[0] : pc.p[0]) * A.bw), sy = Math.round(A.top + (pc.sh ? pc.sh[1] : pc.p[1]) * A.bh);
      let qx0 = W, qx1 = -1, qy0 = H, qy1 = -1;
      for (const c of poly) { if (c[0] < qx0) qx0 = c[0]; if (c[0] > qx1) qx1 = c[0]; if (c[1] < qy0) qy0 = c[1]; if (c[1] > qy1) qy1 = c[1]; }
      const ya = Math.max(A.top, Math.floor(qy0) - 1), yz = Math.min(A.bot, Math.ceil(qy1) + 1), xa = Math.max(A.l, Math.floor(qx0) - 1), xz = Math.min(A.r, Math.ceil(qx1) + 1);
      const colIdx = [];
      for (let y = ya; y <= yz; y++) for (let x = xa; x <= xz; x++) {
        const i = y * W + x;
        if ((d[i] >>> 24) < 16 || lab[i] || !pointInPoly(x, y, poly)) continue;
        lab[i] = pid;
        if (x >= px - 14 && x <= px + 14 && y >= py - 14 && y <= py + 14 && Math.hypot(x - px, y - py) <= 14) colIdx.push(i);
      }
      const sizes = []; let top = 0;
      for (let y = ya; y <= yz; y++) for (let x = xa; x <= xz; x++) {
        const s = y * W + x; if (lab[s] !== pid || vis[s]) continue;
        const id = sizes.length; let h = 0, n = 1; q[0] = s; vis[s] = 1;
        while (h < n) {
          const c = q[h++]; comp[c] = id; const cy = (c / W) | 0, cx = c - cy * W;
          const x1 = cx - 2 < A.l ? A.l : cx - 2, x2 = cx + 2 > A.r ? A.r : cx + 2, y2 = cy + 2 > A.bot ? A.bot : cy + 2;
          for (let ny = cy - 2 < A.top ? A.top : cy - 2; ny <= y2; ny++) for (let j = ny * W + x1, je = ny * W + x2; j <= je; j++) if (lab[j] === pid && !vis[j]) { vis[j] = 1; q[n++] = j; }
        }
        sizes.push(n); if (n > sizes[top]) top = id;
      }
      const keepMin = sizes.length > 1 ? Math.max(28, Math.floor(sizes[top] * 0.28)) : 0;
      const f = [W, H, -1, -1];
      for (let y = ya; y <= yz; y++) for (let x = xa; x <= xz; x++) {
        const i = y * W + x; if (lab[i] !== pid) continue;
        if (comp[i] !== top && sizes[comp[i]] < keepMin) { lab[i] = 0; continue; }
        if (x < f[0]) f[0] = x; if (x > f[2]) f[2] = x; if (y < f[1]) f[1] = y; if (y > f[3]) f[3] = y;
      }
      res.push({ px, py, sx, sy, minX: f[0], minY: f[1], maxX: f[2], maxY: f[3], colIdx });
    }
    return res;
  }
  // After an outline is added only the reference boxes of buildRig0 are redone, since swing amplitude depends on them.
  function replayRig(spr, cfg, A) {
    const G0 = RECIPES[spr];
    let G = fitRecipe(G0, A) || (G0.prev ? fitRecipe(G0.prev, A) : null);
    if (!G) return null;
    if (G !== G0 && G !== G0.prev) {
      const ref = refParts(cfg, A);
      G.parts = G.parts.map((q, p) => { const r = ref[p]; return Object.assign({}, q, { colIdx: Int32Array.from(r.colIdx), geo: Object.assign({}, q.geo, { px: r.px, py: r.py, sx: r.sx, sy: r.sy, fit: [r.minX, r.minY, r.maxX, r.maxY] }) }); });
      G.prev = G0.prev || G0; RECIPES[spr] = G;
    }
    const W = G.W, N = G.W * G.H, d = A.data, keep = G.keep, t = new Uint32Array(N);
    for (let i = 0; i < N; i++) if (keep[i]) t[i] = d[i];
    const shade = (c, k) => rgb((c & 255) * k, ((c >> 8) & 255) * k, ((c >> 16) & 255) * k);
    for (const o of G.ops) {
      if (o[0] === 0) t[o[1]] = shade(d[o[2]], 0.9);
      else if (o[0] === 2) t[o[1]] = shade(t[o[2]], 0.95);
      else {
        const rim = o[1], q = o[2]; if (!q.length) continue;
        let cr = 0, cg = 0, cb = 0;
        for (let k = 0; k < rim.length; k++) { const c = t[rim[k]]; cr += c & 255; cg += (c >> 8) & 255; cb += (c >> 16) & 255; }
        cr /= rim.length; cg /= rim.length; cb /= rim.length;
        for (let k = 0; k < q.length; k += 2) { const c = t[q[k + 1]]; t[q[k]] = rgb(((c & 255) * 0.85 + cr * 0.15) * 0.93, (((c >> 8) & 255) * 0.85 + cg * 0.15) * 0.93, (((c >> 16) & 255) * 0.85 + cb * 0.15) * 0.93); }
      }
    }
    for (const i of G.gone) t[i] = 0;
    for (const i of G.ink) t[i] = d[i];
    const parts = G.parts.map(q => {
      const pix = new Array(q.idx.length * 3); let minX = W, maxX = -1, minY = G.H, maxY = -1;
      for (let k = 0; k < q.idx.length; k++) { const i = q.idx[k], x = i % W, y = (i / W) | 0; pix[k * 3] = x; pix[k * 3 + 1] = y; pix[k * 3 + 2] = d[i]; if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; }
      const ci = q.colIdx; let r = 0, g = 0, b = 0; const n = ci.length;
      for (let k = 0; k < n; k++) { const c = d[ci[k]]; r += c & 255; g += (c >> 8) & 255; b += (c >> 16) & 255; }
      const pt = Object.assign({}, q.geo, { col: n ? [(r / n) | 0, (g / n) | 0, (b / n) | 0] : [92, 66, 58], pix, minX, maxX, minY, maxY });
      if (q.si) pt.sw = swatch(d, q.si, pt.col);
      return pt;
    });
    return { torso: t, parts, cut: 1, tiny: G.tiny };
  }
  // Removes pinprick islands that rotation resampling can shake loose.
  let SPK = new Uint8Array(0), SPQ = new Int32Array(0);
  function despeck(out, fw, fh, maxN) {
    // Padded occupancy grid (one empty cell around the frame) with scratch buffers shared between bakes.
    const pw = fw + 2, size = pw * (fh + 2);
    if (SPK.length < size) { SPK = new Uint8Array(size); SPQ = new Int32Array(size); } else SPK.fill(0, 0, size);
    const g = SPK, q = SPQ;
    for (let y = 0, s = 0, o = pw + 1; y < fh; y++, o += 2) for (let x = 0; x < fw; x++, s++, o++) if ((out[s] >>> 24) >= 16) g[o] = 1;
    for (let y = 0, s = pw + 1; y < fh; y++, s += 2) for (let e = s + fw; s < e; s++) {
      if (!g[s]) continue;
      let h = 0, n = 1; q[0] = s; g[s] = 0;
      while (h < n) {
        const c = q[h++];
        if (g[c - 1]) { g[c - 1] = 0; q[n++] = c - 1; }
        if (g[c + 1]) { g[c + 1] = 0; q[n++] = c + 1; }
        let u = c - pw - 1;
        if (g[u]) { g[u] = 0; q[n++] = u; } u++;
        if (g[u]) { g[u] = 0; q[n++] = u; } u++;
        if (g[u]) { g[u] = 0; q[n++] = u; }
        u = c + pw - 1;
        if (g[u]) { g[u] = 0; q[n++] = u; } u++;
        if (g[u]) { g[u] = 0; q[n++] = u; } u++;
        if (g[u]) { g[u] = 0; q[n++] = u; }
      }
      if (n <= maxN) for (let i = 0; i < n; i++) { const c = q[i], r = (c / pw) | 0; out[(r - 1) * fw + (c - r * pw - 1)] = 0; }
    }
  }

  function phaseOf(atk) {
    const f = atk.f;
    if (f === 'u0') return { stage: 'u', t: 0.35 };
    if (f === 'u1') return { stage: 'u', t: 0.62 };
    if (f === 'u15') return { stage: 'u', t: 0.84 };
    if (f === 'u2' || f === 'a1') return { stage: 'u', t: 1.0 };
    if (f === 's1') return { stage: 's', t: 0.36 };
    if (f === 's12') return { stage: 's', t: 0.60 };
    if (f === 's2' || f === 'a2') return { stage: 's', t: 1.0 };
    if (f === 's23') return { stage: 's', t: 0.82 };
    if (f === 's3') return { stage: 's', t: 0.50 };
    if (f === 'r0') return { stage: 'r', t: 0.60 };
    if (f === 'r1') return { stage: 'r', t: 0.35 };
    if (f === 'r2') return { stage: 'r', t: 0.15 };
    return { stage: 'u', t: 0.5 };
  }

  // Distinct, weighty attack choreography per style!
  // Returns { ang (deg for side=+1; mirrored for side=-1), tx, ty (frac of bw/bh), lean, crouch }
  function stylePose(style, atk, highWep) {
    const ph = phaseOf(atk);
    const t = ph.t;
    const hw = highWep ? 0.74 : 1.0;

    if (style === 'dual_slam') {
      if (ph.stage === 'u') return { ang: -(62 + 56 * t), tx: 0.03 * t, ty: -0.07 * t, lean: 0, crouch: -0.04 * t, dual: 1 };
      if (ph.stage === 's') return { ang: -34 * (1 - t) - 6, tx: 0.05 * t, ty: 0.14 * t, lean: 0, crouch: 0.13 * t, dual: 1 };
      return { ang: 12 * t, tx: -0.02 * t, ty: 0.02 * t, lean: 0, crouch: 0.03 * t, dual: 1 };
    }
    if (style === 'heavy_overhead') {
      if (ph.stage === 'u') return { ang: -(54 + 52 * t) * hw, tx: 0.05 * t, ty: -0.08 * t, lean: -0.06 * t, crouch: -0.03 * t };
      if (ph.stage === 's') return { ang: 24 + 28 * t, tx: -0.06 * t, ty: 0.07 * t, lean: 0.09 * t, crouch: 0.06 * t };
      return { ang: 18 * t, tx: -0.02 * t, ty: 0.02 * t, lean: 0.03 * t, crouch: 0.02 * t };
    }
    if (style === 'cleave') {
      if (ph.stage === 'u') return { ang: -(56 + 44 * t), tx: 0.04 * t, ty: -0.07 * t, lean: -0.06 * t, crouch: -0.02 * t };
      if (ph.stage === 's') return { ang: 28 + 30 * t, tx: -0.05 * t, ty: 0.05 * t, lean: 0.08 * t, crouch: 0.05 * t };
      return { ang: 20 * t, tx: -0.02 * t, ty: 0.02 * t, lean: 0.03 * t, crouch: 0.02 * t };
    }
    if (style === 'thrust') {
      if (ph.stage === 'u') return { ang: -(32 + 24 * t), tx: 0.03 * t, ty: -0.03 * t, lean: -0.05 * t, crouch: 0.03 * t };
      if (ph.stage === 's') return { ang: 12 + 12 * t, tx: -0.02 * t, ty: 0.04 * t, lean: 0.08 * t, crouch: 0.04 * t };
      return { ang: 8 * t, tx: -0.01 * t, ty: 0.01 * t, lean: 0.03 * t, crouch: 0.01 * t };
    }
    if (style === 'flail') {
      if (ph.stage === 'u') return { ang: -(52 + 40 * t), tx: 0.04 * t, ty: -0.06 * t, lean: -0.05 * t, crouch: -0.02 * t };
      if (ph.stage === 's') return { ang: 30 + 28 * t, tx: -0.06 * t, ty: 0.05 * t, lean: 0.07 * t, crouch: 0.04 * t };
      return { ang: 18 * t, tx: -0.02 * t, ty: 0.02 * t, lean: 0.03 * t, crouch: 0.02 * t };
    }
    if (style === 'mace') {
      if (ph.stage === 'u') return { ang: -(44 + 34 * t), tx: 0.04 * t, ty: -0.06 * t, lean: -0.05 * t, crouch: -0.02 * t };
      if (ph.stage === 's') return { ang: 28 + 26 * t, tx: -0.06 * t, ty: 0.05 * t, lean: 0.08 * t, crouch: 0.05 * t };
      return { ang: 16 * t, tx: -0.02 * t, ty: 0.02 * t, lean: 0.03 * t, crouch: 0.02 * t };
    }
    if (style === 'staff') {
      if (ph.stage === 'u') return { ang: -(24 + 18 * t), tx: 0.02 * t, ty: -0.07 * t, lean: -0.04 * t, crouch: -0.03 * t };
      if (ph.stage === 's') return { ang: 22 + 14 * t, tx: -0.05 * t, ty: 0.04 * t, lean: 0.06 * t, crouch: 0.03 * t };
      return { ang: 10 * t, tx: -0.01 * t, ty: 0.01 * t, lean: 0.02 * t, crouch: 0.01 * t };
    }
    // 'claw'
    if (ph.stage === 'u') return { ang: -(48 + 38 * t), tx: 0.04 * t, ty: -0.06 * t, lean: 0, crouch: -0.03 * t, dual: 1 };
    if (ph.stage === 's') return { ang: 24 + 24 * t, tx: -0.06 * t, ty: 0.06 * t, lean: 0, crouch: 0.07 * t, dual: 1 };
    return { ang: 14 * t, tx: -0.02 * t, ty: 0.02 * t, lean: 0, crouch: 0.03 * t, dual: 1 };
  }

  function rowEnds(pix) {
    const rows = new Map();
    for (let i = 0; i < pix.length; i += 3) { const x = pix[i], y = pix[i + 1], r = rows.get(y); if (!r) rows.set(y, [x, x]); else { if (x < r[0]) r[0] = x; if (x > r[1]) r[1] = x; } }
    const e = []; for (const [y, r] of rows) e.push(r[0], y, r[1], y);
    return e;
  }

  // ---- fndS81 (run 8, polished run 9): custom two-handed greatsword poser for s_uknight (Sir Valcor) ----
  // Geometry authored in the 136x216 base sprite. The embedded layers hold only source-pixel indices,
  // small brightness gains and part tags (never colours), so every rebuild samples the live, recoloured base.
  const VK = { seen: 0, maps: null };
  const VK_L = [[136,216],[64,180],[48,26],[40,26],[22,22],[24,20],[36,12]], VK_G = [100,100,100,75,75,75,90,90,90,85,85,85,80,80,80,70,70,70,95,95,95,65,65,65,60,60,60,55,55,55,45,45,45,116,100,94,77,66,63,66,57,54,99,86,81,72,62,58,55,48,45,44,38,36,33,28,27,47,44,43,52,49,48,63,58,57,68,63,62,79,73,71,84,78,76,94,88,86,89,83,81,74,68,66,37,34,33,58,54,52,42,39,38,100,93,90,105,98,95,110,102,100,116,107,104,121,112,109,126,117,114,131,122,119,35,35,35,40,40,40,50,50,50,110,110,110,105,105,105,120,120,120,115,115,115,30,30,30,25,25,25], VK_INK = 26752;
  const VK_MAP = 'ALcBD+wCAAQAFQsqAABwG+ABAAATGyYAAG8b3gEAABIjJAAAbxveAQAAEiMkAABuI9wBAAASIyQAAG4j3AEAABIrJAAAbCvYAQAACQsSAAAJIxIAAGwr2AEAAAgbEAAACCsQAABqK9QBAAAIKxAAAAcrDgAAaivUAQAABzsOAAAGMwwAAGkr0gEAAAVbCgAABDMIAABoM9ABAAAEawgAAAMzBgAAaDPQAQAAA3sGAAACMwQAAGg70AEAAAGLAgAAATsCAABn+wLOAQAAZ/sCzgEAAGf7As4BAAARDyIAAABW/wCsAQAEABEfIgAAAFX/AKoBAAQADxceAAAVAQBZ37IBAAQABx8OAAAABQsKAB0BAFrXtAEABAAGDwwAAC0BAAQPCAAAFQEATy8PAckCAAfP0AEABAAGDwwAAD0BAAMXBgAADQEATj8NAckCAAbP0gEABAAFDwoAAEUBAAQPCAAADQEVAABMRxEByQIABr/WAQAEAAUPCgAATQEABQ8KAAANARUAAEtPEwHJAgAED9YBAAC9BBUAAAITBABdAQADHwYAAA0BAElfDwHJAgAED9YBAAC9BC0AbQEtAA0BAEhvDQHJAgAED9oBAACtBC0AhQENAA0BDQANAQBHD8YIAEELAQBv1wgByQIAAg+uTAFYD4sCAWCvv0gABA+YSABoD4wCAHAXo0oAAKUBAAEPAgAAAEQPtAYAQQsBABetAgHJAnOVBAEAAQ/ATgF4D4sCAWCvz0oABA+oSgBoD4wCAIABF7NMAAClAR0AAEAPsAgAwQIPjwQAQQsBACcZAckCc5UEAQABD9A/AVgPiwIBYK/fOwAED7g7AGgPjAIAcBfDPQAAvQENAAA9DwMAyQIPkgIAQS/8AQHJAoOVBAEAAQ/QPwFYD4sCAWCv3zsABA+4OwBoD4wCAHAXwz0AAM0BADonAQHJAiuWBAGDlQQBAAEP0D8AWA1gr/M9AAQPyD0BaA1wD789AADdAQA4NwEByQILlgQBC5UEAQuWBAGTlQQBD9YdARAPgCIBWA+LAgFgn987AAQPvDsAaA+MAgBwD/dFABAPsAgAAOUBADbnAQHJAg/yQwF4D4VIARAP3kEAYA1kj+M7AAQPwDsBbA1oD+s2ARAPnD0BgAEP30EAAO0BADTvAQHJAg/yMgFYD/QOAXgPoTcBEAsCAY/XCAAED9owABALmy4AD5o9AIABD/MOAHAP4zAAAPUBADL3AQHJAg+CNQFYC4sCAQuLAgEP9A4BeA/TEAEUf5ctAAQP3BcAFA/0JQCAAQ/zDgBwC4wCAAuMAgALjAIA/wD/NAABADD/AAEByQIPgjUBWAuLAgELiwIBC4sCAQ/0DgF4D9UQARBvhSsABA/goQEAEA+bZgCAAQ/zDgBwC4wCAAuMAgALjAIAC4wCAP8A/zQAAQ0AAC8PkgQAyQLzmQQBF4I1AFgLjwIAC48CABOPAgMP/hADiAFfuzcABA+2OQCQARfvDgJwCwECCwECEwEB/wHvMgABADAXlAQByQLzlQQBD5YCARAP5DABWAuLAgETiwIDCwEDD/4QA4gBT6c1AAQPpjcAkAEP7w4AcBOQAgILAQILAQIPzTICEAvaJQL/AaEqAAENAAAvD5IEAMkC+wCZBAEPljcBeA/4lAEBEA+PmQEBWBOLAgMLAQMLAQMPAQNgD/4QA4wBN48zAAQNAA+2KABwC5ACABOQAgILAQIPxsEBAhAPycEBAoABD4ERAnD/AqEoAAEALheUBAHJAvsAlQQBD5YmAVgP9A4BeAuLAgEPzT8BEA+0OwFYC48CAQuPAgELjwIBD48CAWAP8A4BjAEniTMABA0AD6YmAHALkAIAC5ACAAuQAgAPwRkAEA/cHQCAAQuMAgAP8w4AcAuMAgALjAIAC4wCAP8AqyoAAQ0AAC0PkgQAyQLjmQQBD+THAQEQF6mbAQBYC48CAAuPAgALjwIAD7MkAAAPlDEAeA+1KAAQD90IAAAP2ioAWAuTAgALkwIAH7EmAAAPhiIAcAuQAgALkAIAC5ACAAuQAgAPxSoAAA/UGQAQD6AXAIABD/MOAHALjAIAC4wCAAuMAgAfoygAAPUBAC4XlAQByQLLlQQBAAIP0jABeA+bCAEQCwIBD/YBAVgLiwIBC4sCAQuLAgE3nyIAAA+eJABYC5MCAA+TAgBwC5ACAAuQAgALkAIAC5ACAAuQAgAPkAIAgAEP1SwAAA/0HwBwC4wCAAuMAgA/iyQAAOUBAC4XlAQByQLDlQQBD5oCAQEAARfYIQNYCwIDD4IRA3gPwT0DEA/GPQNYCwIDCwIDCwIDD5EgAwAPkCADWA/+EAN4DwEDWAsBAwsBAwsBAw8BA3ALogQDC6IEAwuiBAMLogQDD6IEA4ABD90MA3ATogQCCwECCwECT6koAADVAQ0AAC0PkgQAyQLDmQQBF5YCAAEAARfUIQNYCwIDCwIDD4IRA3gPwz0DEAvEFwMPhiYDWBehIgAAD/4dAFgLkwIAD+wOAHgLkwIAD5MCAFgLkwIAD5MCAHAPhSIAAA+mJgBwD5ACAIABD7UoAAAP1hsAcAuQAgATkAICCwECV50mAADdAQ0AACsPkgQAyQLLmQQBF5YCAAEPoBkAmAEPpAYAoAENqAEPAQCwAQ8BALgBDwADwAEXAADIAQsBAA8BANABCwEAD5ICAFgLkwIAC5MCAAuTAgAP7A4AeA+TAgBYD6kmAAAPpiYAcA+lJgAAD8YZAHALkAIAC5ACAAuQAgALkAIAD4UiAAAP3B0A2AFX2x0AAN0BAAQPCAAAACcXigQByQK7lQQBH5ICAAEPkBcA6AEPlgQAsAEPAQDYAQ8BALgBDdABFwEAyAELAQALAQALAQALjwIAD7AGAFgLkwIAC5MCAAuTAgAX0RkAAA+WJACAAQ+VJAAAD7YXAHALkAIAC5ACAAuQAgALkAIAD/UfAAAPlCQAgAFfkyQAAN0BAAMfBgAAACYXiAQByQK7lQQBH5ICAAEPlhkAsAEPjwIAuAEPAQDAAQ3IAQ8BAPgBEwEAEwEADwEAyAELAQAP0AoAWBedIgAAD+IbAFgLkwIAC5MCAA+TAgBwC5ACAA+iBACoAQ8BAHALkAIAC5ACAAuQAgAP0QoAuAEPjwIAcF+jFQAA5QEAAh8EAAAAJQ8LAMkCC5IEAMOZBAEfkgIAAQ/4FAC4AQ8BANABDwEAyAENgAITAQAPAQD4ARMBABORAgALAQANyAEPyAoAWAuTAgALkwIADcABD6cEAHALkAIAC5ACAAuQAgAPkwIAuAEPtAYAgAELkAIAD+8OArgBDXBfsRcAAO0BAAEfAgAAACTfCQHJAh+SAgABD+gSA9ABDwAA+AENgAITAQALAQATAQATAQAPAQD4AQ+YbwBIF4VrAPgBD/pqAEgP+2oAyAEPAQDAAQ8BAIACD/BqAEgP82oAsAEPAQDAAQ8BALgBD6MVAAAXnhUBwAFnlRUAAP0AAQ0AACMPkgQAyQLjmQQBH5ICAAEPyA4A+AENiAILAQATAQATkQIACwEAFwEAgAILAQALpAYADfgBCwEAD4ptAEgPi20A+AEPAQDQAQ2AAg+5BgDYAQ+2BgCwAQ+AbQBID5mAAQAAD5ATAMABD48TAAAPjBMBwAEN0AFfgxMAAP0AAQ0AACMPkgQAyQLjmQQBH5ICAAEPqAoAgAINkAITAQALAQATAQAXAQCIAgsBAAsBABeUBACAAgsBAA34AQsBAA3QAQ8BAIgCD7kGANgBC7YGAA8BAdABDcABCwIBDdABEwIBC5MEAV/LCgAA9QEAJA+UBADJAuOZBAEfkgIAAReaCAOQAguQAgANmAITAQAPAQCQAhMBAAsBABekBgCIAgsBAA2AAhMBAw+SAgPQAQ+QAgOIAg+nBAPYAQvICAMXkAIB0AELkgIBEwIBFwIByAFf0QwAAHUBN7IuAAgNUE+xLgABACQPlAQAyQJDmQQBD5wCATAPhC4AUC0Id7cwAckCF5YCAAEP+gMAmAITAQATAQALAQATAQALAQAXlAQAkAILAQAXAQCIAgsBAA2AAg8BAMgBDwEAkAIPCQDYAQ8GALgBDwEAyAEXAQHQARcCAcgBCwIBFwIB+AFPrwgAAA+CBALIAQ3QAV+dCAABR7IuAAgNUA+WpgEAGAsBAC/F1AEAAQAoLwEByQIPlgIBMAsCAQsCAQ+GLgBQPQhfvzAByQIXkgIAAQ1BDyUAmAINoAITAQELAgETAgATAQAXpgYAmAIXkQIAkAIPAQCIAhMBAA8BAMgBDZACDwsA2AEPCAG4AQ3IARMCAQsCARcCAfgBE5ICAU+fBgAADxkA+AEPAQDIAU8cAAFXsi4ACA1QD/ahAQAYGwEAD6XQAQABACwPAQDJAgACD4wCAAALAQAPAQAwD4QuAFBNCE/HMAHJAheSAgBBFyEAmAIPlQIAoAILAQALjwIBFwAAqAILAQAPAQCgAhOoBgAXAQCYAg8BAJACCwEADYgCCwEADfgBDwEAmAIPCwDYAQ8IAMABDwEB+AENyAELAgEN+AELAgELAgENgAITAgELpwYBL64EAAAPpwIA+AETkgIBCwIBDdABDwIBwAEvJgABZ7IuAAgNUA/WnQEAGCsBAAAuD/vJAQAACwEADwEAMBeELgBQVQgvzzAByQIP7gEB0AEPAgH4AQ8iAUEPGwGYAgsCAQuLAgEPAgGgAgsCAQuPAgEPAgGoAhuLAgELoAQBDwIBoAILAgANmAILAQANkAILAQALAQAN+AEPAQCYAg8LANgBDwgAwAEXAQH4AQsCAQsCAQ2AAhMCAQsCAQsCARubBAALjAIACwEAD5ACAPgBCwEACwEAC4wCAAsBAQ3QAQ8CAcABDwIB2AEPkAIBsAEP4wEBAW+2LgAIFVAPtpkBABgrAQAALg/bxQEAAA8BADALAQALAQAPhi4AUGUID9cwAMkCD/QDA9gBDwAAwAEN0AEPAQD4AQ8BAIgCFwADmAILkgIDF5ACA6ACC5ICAw+QAgOoAhsBAQsCAA2gAgsBAAuMAgAXAQCYAg8BAJACC5MCAA8BAIACDZgCDwkA2AEPBgHAAQ2AAg8CAfgBC5QCARcCAYACCwIBC4sCARMCARsCAAuQAgALAQEXAAL4AROPAgELkgIBDdABDwIBwAEPAgHYAQ8AArABDegBb74qAAgNUBealQEBGCsCAAAsD7XBAQAACwUADwIAMAsFABMBAReKLgBQZQgP8y4A2AEPAQDAAQ3QAQ8BAPgBDwEAiAIPjwIAmAITAQAXAQOgAhOSAgMPkAIDqAITkAIBFwIBoAITAgEXAgGYAguLAgEPAgCQAg2AAg8BAKACD4YCANgBD4kCANABDwEBgAIN+AEPAgGAAhOQAgATAQATAQATAQALAQALAQIXAAH4AQuSAgETAgELAgEPkAIB0AEPAgHAAQ8CAdgBDbABDwIB6AFn4C4ACBVQF/qQAQEYMwIAACwPl70BADATDwEbDgEXji4AUF0ID/MuANgBDwEAwAEN0AEPAQP4AQ8AAIgCDZgCEwEACwEDFwAAoAILkQIACwEAEwEBEwIBCwIBDZgCEwIBCwIBDwADkAINgAIPiQIDoAIPuAgD2AEPlwQD0AEPqgYCgAIPAAD4AQ2AAhMBABMBABMBABMBAAsBAAsBAhcAAfgBC5ICARMCAQsCAQ8AAtABDcABD48CAdgBDbABDwIB6AFf4C4ACBVQD96MAQEQFRgzAgAAKw/5uAEAMAsBAAsNACsKAReSLgBQTQgNUA/zLgDYAQ8BAMABDwAD0AEN+AEPkAIAiAINmAILAQALAQALjwIACwEAD48CAKACCwEACwEAEwEBEwIBFwIBmAITAgELAgENkAINgAIPiwIBoAIPAADYAQ3QAQ+MAgCAAhX4ARcBAIACEwEAEwEAEwEACwEADwEA+AELAQALjAIACwEAC4wCAAsBAAsBAQ3QAQ8CAsABDwAB2AENsAEPAgHoAQ/gLgBQTQgVUBfCiAEBEBUYMwIAAC0P5bQBADALCgArAQEXlC4AUD0IFVAP8y4A2AEPAQDAAQ+PAgDQAQ8BAPgBDwEAiAIPAQCQAg8BAJgCC48CAAsBAAsBAAuNAgATAQMTkAIBEwIBEwIBEwIBFwIBkAINgAIPAgGgAg8CAdgBDwIB0AEPAgCAAhX4AQsBAA2AAhMBABMBABMBABcBAvgBC48CAgsDAguPAgILjwICCwECC48CAg+PAgLQAQ+PAgLAAQ+PAgLYAQ8BArABD48CAugBF84sAFA9CBVQF6aEAQEQN5OqAQAAI7sIAAArH4ACATALDgEbAgELAgELAgELCQE/oi4AUA+sUQAID52AAQCoAQ8BA9gBDwAAwAEN0AEPAQD4AQ8BAIgCDZACC5MCAA8CAJgCCwEAC5MCAAsCABMBAxOQAgETAgETAgELAgENkAITAgENgAIPAgGgAg8CAdgBDwIB0AEPAgCAAhX4ARMBAAsBAA2AAhMBABcBAPgBEwECC48CAguTAgILAgILjwICC5MCAgsCAQ3QAQ8CAcABDwIB2AEPAAKwAQ3oAQ+PAgKYAQ/4rAECCD+1ggEAUCeOgAEBEA/zpQEBABf0pQEBEBfnpQEAAAu7CAATvAgAC7sIAAAsJ4ICATAbEAELAgELAgELAgELCwELAgELAgELAgEP3H8BGBcCACANCA+fgAEDqAEN2AEPkAIAwAEN0AEPAQD4AQ8BAIgCD48CAJACEwEACwEDFwAAmAILkQIACwEACwEACwUACwEACwEACwEBDZACEwIBEwIBDYACDwIBoAIPAgHYAQ8CAdABDwIAgAIV+AETAQATAQALAQALAQALAQALAgALAQATAQITkQICE48CAQsCAQ+QAgHQAQ8CAcABDwIB2AENsAEPAgLoAQ2YARfYqAEACBMBAUUQD9OhAQEAF9ShAQEQCwIBD4GqAQEAG8AIAAu7CAAAKy+EAgEwGxIBCwIBCwIBCwIBCwIBCw8BCwIBCwIBD95/ARgXAgAgDQgPr4IBAKgBDwEA2AEPAQC4AQ3QAQ8BA8gBDwAAgAINkAITAQATAQMTkgIDC5ACAw+QAgGYAg2QAgsCAQsBAQsCAQsCARMCARMCAQ2AAg8CAaACDwIB2AEPAgHQAQ8CAIACFfgBEwEACwEACwEACwEACwIAEwEACwEAEwECE5ECAhOPAgELAgEPAALQAQ24AQ+PAgHYAQ2oAQ8CAegBH9ioAQAIEwEBPRAXt50BAAAXsJ0BARATAgAfqZ0BAAATuwgAACovggIBMBMSAQsCAQsCAQsCAQsCAQsRAQsCAQsCAQsCAQsCAQ/efwAYDSANCA+vggEAqAEPAQCwAQ8BALgBDwADwAENyAEPkAIAgAINiAIXAQCQAguRAgALAQALjwIACwEACwEAEwEBEwIBEwIBEwIBEwIBDYACDwIDoAIPAALYAQ3QAQ+PAgCAAhX4ARMBABMBABMBABMBAAsBAAsBAAsBAAuMAgATAQILkQICD48CAcgBDdABDwICuAEPAAGwAQ2oAQ8CAaABH7ikAQAIEwEBPRAPl5kBAQAfmJkBARALAgEfhZkBAAAbuwgAACgXhgIBMAABEwEBCw4BCwIBCwIBCwIBCwIBCwIBCwIBCwIBCxMBCwIBCwIBCwIBCwIBD95/ABgNIA0ID6+CAQDoAQ8BALABDwEA2AEPjwIAwAEPAQDIAQ8BAPgBDYgCDwEAkAILjwIACwEACwEAC48CABMBAxOQAgETAgETAgETAgETAgENgAIPAgGgAg8CAdgBDwIB0AEPAgCAAhX4ARMBABMBABMBABMBABMBAguPAgILAQILjwICC48CAgsBAg+PAgHIAQ3AAQ8CAbgBDwIBsAEPkAIB6AEPAgGgAR+YoAEACBMBATUQJ/uUAQAAD+yUAQAQH+uUAQAAD+qUAQAQH6WdAQAAACgfhgIBMAACCxABCwEBEwIBCwIBCwIBCwIBCwsBCwIBCwIBCwIBCwIBCwUBD+B/ABgVIA0ID7GCAQCYAQ8AA6ABDwAA6AENqAEPAQCwAQ3YARcBA7gBE5ICAQ+NAgGQAhMCAxOQAgETAgETAgETAgETAgENgAIPAgGgAg8CAdgBDwIB0AEPAgCAAhX4ARMBABMBABMBABMBABMBAguPAgIXAACwARMDAg+PAgGoAQ3oAQ8CAaABDwACmAEPAAHwAQ3gAR/2mwEACBMBATUQR9uQAQAAD8qQAQAQJ4WZAQAAACcfhAIBMAABCxABIwIBCwIBCwIBCwkBCwIBCwIBEwIBCwIBCwIBCwcBF+R/ACANCA/BhAEA8AEPAAOgAQ8AAOgBDagBDwEAsAEN2AEXAQO4AROSAgELkgIBEwIBF5sEAZACEwIBEwIBEwIBEwIBDwEBgAIPAgGgAg8CAdgBDwIB0AEPAgGAAhcGAPgBEwEAEwEAEwEAEwEAF5wEALABEwEDE5ICAQuSAgEPAgGoAQ3oAQ8CAaABDwACmAEN4AEn0JcBAAgTAQE1EEe7jAEAAA+qjAEAEC/llAEAAAAnH4ACATALEAELAgEjAgELAgELAgELCQELAgELAgELAgELAgELAgELBwEP5H8AGA0gDQgPw6YBAKABDwEAqAEPAQCwAQ8BA7gBDcABD5ACA8gBD5ACA/gBDwIDgAILkAIDC5ACAw+WJAO4AROQAgETAgELkgIBD50EAZACEwIBEwIBEwIBDYACDwIBoAIPAgHYAQ8CAdABDwIAgAIV+AETAQATAQALAQAXngQDsAELkgIDE5ACAAsBAA+HIgDQAQsBAAsBAA+MAgDAAQ8BALgBDwEC2AENqAEPjwIC6AEPjwICmAEntLUBAAgTAQE9EDeXiAEAAA+KiAEAEDfFkAEAAAAoH/4BATALEgELEQErFgELAgELAgELAgELAgELAgELEwELAgEP5n8AGBUgD8GmAQCgAQ8BAKgBDwEAsAEPAQDYAQ8BAMABD5MCANABDwEA+AEXAQOAAguQAgMLAgMLkAIDC9QKAxfQGwG4AROSAgETAgEXiwIBkAITAgENgAILAgMPAALYAQ2AAguPAgAV+AETAQAXjAIAsAETAQATkQIAD8EZANABC8UIAAsBAAuMAgATAQIPjwICwAEPjwICuAEPAgKwAQ+PAgKoAQ+PAgKgAQ+PAgKYASeSsQEACBMBAT0QL/eDAQAAD+qDAQAQP6WMAQAAACgv/gEBMCsWAQsCAQsCAQsCAQsCAQsCAQsTAQsCAQ/mfwAYFSANCA/DpgEA6AEPAQCwAQ8BANgBDwEAuAEPAQPQAQ3IAQ+QAgOAAguQAgMLAQMTkAIDC5ACAwsCAwuQAgMLkAIDD6AmA7gBE5ACAQuSAgETAgEPnQQBkAINgAILAgEPAgHYAQ8CAYACCwIADfgBF54EALABEwEDC5ICAwuQAgMP/yED0AELkAIDC5ACAwueBAMTkAICC48CAgsCAguPAgIPjwICwAEN2AEPjwICsAEPjwIC6AEPjwICoAEPjwIC8AEn8qwBAAgTAQE1ECfbfwAAD8x/ABATAQBHhYgBAAAAJy/8AQEwKxYBCwIBCwIBCwIBCwIBCwIBCxMBCwIBCwIBD+p/ABgNIA0ID7WkAQCwAQ8BANgBDwEDwAEN0AEPkAIAyAEPAAOAAg8AAYgCFwADkAILkAIDD5ACA4ACEwEDC5ACAwuQAgMLkAIDC5ACAwuQAgMPoCYDuAETkAIBCwIBFwAC2AELrwYCE5ACAw+SAgOwAROQAgALAQAPkSQA0AELAQALAQALAQALAQATAQILAgIPjwIC+AETjwICC40CAg8AAdABDcABDwIC2AENsAEPjwIC6AEvwKYBAAgTAQE1EB+7ewAAF7B7ARATAgBH5YMBAAAAKCf6AQEwOxgBCwIBCwIBCwIBCwIBCw8BCwIBD+h/ABgNIA0ID7WkAQCoAQ8BANgBDwEAuAEPAQPQAQ8AAMgBDwAD+AEPAAGIAg2QAgsCAQuLAgELAgELjwIBCwIBCwIBDwIBgAILAgELjwIBCwIBCwIBCwIBCwIBD4AiAbgBFwAC2AETkQIAC5ECAA2wAQ//IQDQAQsBAAsBAAsBAAsBAAuQAgALAQAPAQD4AQsBAAsBAAuQAgALAQALjAIACwEADwACyAEPAAHQAQ8AArgBDdgBD48CAqgBD48CAugBL6CiAQAIEwEBNRAfm3cAABeQdwEQD4d3AQBTtwgAACcPkAIAMBsbAUMYAQsCAQsCAQsCAQsNAQsCAQ/ofwAYFSAPtaQBAKgBDwEAsAEPAQC4AQ8BAMABDwEAyAEPjwIA+AEPAQCAAg+PAgCQAhMBABOVAgALkQIAGwEBCwIAFwABgAILAgELjwIBCwIBF8AIAcgBD8AZAdgBF7sZAMgBD78IANABCwEAC5ACABMBAA8DAPgBGwEAEwECC5ECAhMEAQsCAQ+QAgHIAQ8CAcABD5ACAbgBDwIBsAEPAgGoAQ8CAegBL5KgAQAIEwEBNRA3+3IAAFu7CAAAJQ+OAgAwGwEBCxcBSxgBCwIBCwIBCwIBCw0BD+p/ABgVIA0ID/ebAQDoAQ8BA6gBDcABD5ACA9ABDfgBD5ACA4ACD5QCA4gCDwEDkAILlAIDC58EAwsCAwsDAxuQAgETAgALAwATAQEPAgGAAhXIAQ+SAgO4ARcAAMgBDdABFwEA+AETAQALAwAbAQALAQALkgIAC4wCAAuuBgALBQALkAIADwUA0AEPAQLAAQ3YAQ+PAgKwAQ2gATeekQEACBMBAT0QH9duAABzuwgAACQPigIAMAsBAGMBAQsBAQsCAQsCAQsCAQ/qgQEBQBeFAgAgDQgP+ZsBAKABDwEAqAEPAQOwAQ8AALgBDwADwAEPAADIAQ34AQ8BAIACC48CAAsBAA+PAgCQAhMBAQutBgELjwIBGwIBEwIBCwIBFYACDwIBuAEXAgCAAg34ARMBABsBAAsBAAuQAgATrgYACwEAD4wCANABCwEAC4wCAA8BAcABDwACuAEPAAGwAQ8AAqgBDegBD48CApgBN/6MAQAIEwEBPRAnt2oAAGu7CAAAIw+QAgAwCwUACwEACxsACxQACwUAQwEBCwIBCwIBCwIBCwIBCw8BD+x/ABgVIA0ID/mbAQCgAQ8BAOgBDwEDsAEPAADYAQ3AAQ8BANABD48CAPgBFwEAgAITkQIAE5ECARcCAZACCwIBE68GARONAgELAgEVgAIPAgHQARcCAIACDfgBEwEAE44CAAuwBgATAQAXAQDQAROOAgETkgIBDwIBwAEPkAIB2AEPAgGwAQ8AAqgBDaABD48CApgBN96IAQAIEwEBNRAnm2YAAA+MZgAQd8duAAAAIQ+OAgAwGwEBGxcBCxYBOwIBCwIBCwIBCwIBCwIBCwIBD9p/ABgVIA0IDSgP95sBALACDwEAuAINUA8BA8ACDwAASA8AAUAXAAI4F78IAIACE5ECARMCARMCAQ2QAhMCAQutBgENgAILjwIBDwIB0AEPAgGAAguUAgAN+AETrgYACwEAFdABEwEAEwEAE44CAReyBgNID5ICAcACDwACUA24AhePAgGwAj/KhgEACBMBATUQH/thAAAX8GEBEE+jagAAAAErAgAAIA+KAgAwCwEACwEAAAILCwALFwBLFAELAgELAgELAgELAgEP3H8AGBUgFQgPvbUBAJgBDwEA6AEPAQCoAQ2wAQ+kFQBIDwABQBcAAjgTjwIBEwIBF6kGAYACGwIBEwIBDwIBkAIVgAIPrQYB0AEXsgYAgAIN+AEXAQDQARsBABMBABeqBgBIEwEAEwEDD5ICAcACDVAPoxUB6AENmAEPAgHwAT/wmwEACBMBATUQH9tdAAAP0F0AEF+LZgAAAAIbBAAAIQ+MAgAwAAMTIQFLGAELAgELAgELAgELCwEP6n8AGBUgFQgPrbMBAJgBDwEAoAEPAQCoAQ8AA7ABDdgBD5ACAMABDdABFwEAyAELAQAXnhUBOBOSAgELAgEXqwYBgAITAgELAgENyAELAQEPAgG4AQ8CAcgBCwYADdABEwEAEwEAD6wGAEgTAQATkQIAD6EVALgBEwEBDwIB2AENsAEPAgKoAQ8AAegBDZgBDwIB8AE/wJUBAAgTAQE1EBe7WQAAF7RZARBf52EAAAADCwYAACYPggIAMAsXAFMUAQsCAQsCAQsCAQ/gfwAYFSAVCA+fsQEAmAEPAQCgAQ8BAKgBDwADsAEN2AEPkAIAuAEN0AEXAQDIARMBAwuSAgMLkAIDC5ACAxeqFwE4C5ICARMCAQ+bBAGAAhePAgHIAQ8CAbgBFwIAyAEPkAIA0AEXnAQASBMBAwuSAgMPiRMDuAELkAIDE5ACAQuSAgETAgEPAgHYAQ2wAQ8CAqgBDwABoAENmAEPAgHwAT+QjwEACBMBATUQF5tVAAAPlFUAEGfPXQAAACoPjAIAMAsBAGMBAQsCAQ/ifwAYFSAVCA+PrwEAmAEPAQCgAQ8BAOgBDwADsAEN2AEPkAIAuAENwAEPAQDIAQsBAAsBABOPAgALAQATAQELkAIBCwIBF/4QATgLAgEXAAJAD68GArgBF5ACA0APkgIDSBOQAgAP/RAAuAELAQATjwIACwEAEwEBC5ACAQsCAQsCAQ8CAdgBDbABDwICqAEPAAGgAQ2YAQ8CAfABP+CIAQAIEwEBNRAX+1AAAA/0UAAQb69ZAAAAKQ+KAgAwCwEAYwEBCwIBD+J/ABgVIBUIDSgPga0BAOABEwEAD5ECAPABDwEAmAENoAEXAQDoARMBAwuSAgMLkAIDE5ACAQuQAgETAgETkgIBDwIBoAEP3gwBQA8AAFANQA/dDACgARcBAJgBE5ECAAsBABOPAgALAQATAQELkgIBEwIBFwIB8AEXAgLgAQuRAgILjwICP56AAQAIEwEBNRAf20wAAGu7CAAAKA+MAgAwCwEAcwEBD+R/ABgVIBUIDSgPkcABAOABEwEAD5ECAPABDwEAmAENoAELAQEN6AETAgMLkAIDC5ACAwuQAgMTkAICE40CAROSAgEXAgGgAQ+SAgPgARcAAKABFwEAmAETkQIAEwMDC5ACAwuQAgMLkAIDE5ACAhOPAgAPAQHwAQ3gARMCAguRAgJHjI8BAAgTAQE1EBe7SAAAD7RIABB371AAAAAnD4oCADALAQBzAQEP5n8AGBUgFQgNKA+DvgEAoAEPAQDoAQ8AA6gBDbABD5ACALgBDcABDwEA0AENyAELAQALkwIACwEACwEAEwEBC5QCARMCAROSAgEXAgHAAQ+SAgOwARcAAMABFwEAuAETkQIACwEAE5MCAAsBAAsBAAsBAAuQAgATAQEPAgHYAQ2oAQ8CAugBDwABoAEN8AFH7ooBAAgTAQFNEHfLTAAAACYPjAIAMAsBAHsBAQ/mfwAYFSAVCA0oD/O7AQCYAQ8BAOgBDwADqAENsAEPkAIAuAENwAEPAQDQAQ3IARMBAwuSAgMLkAIDE5ACAQuQAgETAgETkgIBFwIBwAEPkgIDsAEXAADAARcBALgBE5ECAAsBABOPAgALAQATAQELkgIBEwIBDwIBsAENqAEPAgLoAQ8AAaABDfABR76EAQAIEwEBTRB/q0gAAAAlD4oCADALAQBzAQELAgEP5H8AGBUgFQgNKA/juQEAmAEPAQDoAQ8AA6gBDbABD5ACANgBDcABDwEA0AEPAQDIAQsBABOPAgALAQATAQELkAIBEwIBE5ICARcCAcABD5ICA7ABFwAAwAEXAQC4ARORAgALAQATjwIACwEAEwEBC5ACAQsCAQsCAQ8CAbABDagBDwIC6AEPAAGYAQ3wATeOfgAIF7lEAAAXuEQBCA0QD6tEAQA/rEQBEH+LRAAAACQPjAIAMAsBAIMBAQ/mfwAYFSAVCA0oD7OzAQCgAQ8BAOgBDbABDwED2AEPAAC4AQ3QAQ8BAMgBDfgBCwEACwEAC48CAAsBAAsBABOMAgETAgETkgIBDwIB0AELkAIBDwIB2AEPAgHQAQuLAgEXAgDAARORAgATAQALjwIACwEACwEAC4wCAAsBABMBAQ8CAdgBDwACsAENqAEPjwIBoAENmAEPpDMBAA+eQAEID5VAAQAXnkAACBeZQAAAD5pAAAgPmUAAAA+UQAAIH5NAAAA3hEABEIfrPwAAACMPigIAMAsBAHsBAQ8JAQAjAgELAgELBQEPiS8BSAsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCATeELwAAF/o7AAgLAQAn9zsAADfkOwEQh8s7AAAAIg+QAgAwCwUAgwEBDwsBAAsCASMCAQsBAQ+zVQG4Ag8CAcACD5MXAUgPAgE4D6EXAQgPAgEgD4zwAQEQCwIBC/VDAQsCAQvbhQEBCwIBC6cCAQsCAQvA0gEBCwIBC4wzAQsCAQvpmAIBCwIBCwIBCwIBCwIBCwIBCwIBC5YNAQumOQELAgELjyQBCwIBC5EiAQsCAQuoRgELAgELkSIBCwIBC40XAQ8CASAP/hIBCA8CATgPlr8BAUgPAgHAAi+jbAAAD9o3AAgP2TcAAA/aNwAIJ9k3AAA/yDcBEI+rNwAAACGPkAIBMA8PAQALAgELAgETAgETAQELAgEnrxMAwAFzAQELyHsBC7uuAQELAgELAgELAgELAgELwK4BAXPDewAjAQFfqBMAAC+oMwEQp5MzAAAAHw+OAgAwiwEBDw0BADMCAS+xEwDAAXMBAQvIKAELy10BCwIBCwIBCwIBCwIBC9BdAXPDKAAjAQFnqBMAACeELwEQr/MuAAAAHg+KAgAwCwEAewEBDw8BAAsCATMCAS+xEwDAAXMBAQvxRwELAgELAgELAgELAgELAgELAgFz9kcAIwEBZ6gTAAAv5CoBEKfPKgAAAB4PjAIAMAsBAHsBAQ8TAQALAgELAgErAgEP3TkBSAsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAQsCAV/WOQAAL8gmARC3syYAAAAdD4oCADALAQATAQELAQFjAgEPCQEACwcBCwIBuwIBMwIBEwIB6wIAJ6giARC/lyIAAAAcD4wCADALAQATAQEAAQsFAQsCAVMCAQ8NAQALAgELAwHLAgErAgETAgHzAgAXhB4BEKf7HQAAAAEjAgAAHA+KAgAwCwEACwEAAAILCwALAQBLAQFPDwEAcwEBKwIBKwIBEwIB+xUCAAACGwQAABwPggIAMAsBAAACCwEACwEASwEBzxEBACMCASsCARMCAfsWAgAAAhMEAAAbD5ACADALBQALAQAAAgsLAAsBAEsBAc8RAQArAgEjAgETAgH7FgIAAAIbBAAAHA+MAgAwAAILCwALAQBDAQHfEwEAIwIBIwIBEwIB+xcCAAACCwQAACAPhAIAMAsBAEMBAd8TAQAjAgEjAgETAgH7FwIAACIPjAIAMAsBAEsBAb8TAQALAQEbAgEjAgEjAgETAgH7GAIAACIPigIAMAsBAEMBAVcVAQBzAQEjAgEjAgEjAgELAgH7GAIAACEPkAIAMAsFAEMBAc8XAQAjAgEjAgEjAgELAgH7GQIAAB9fkAIBMNcXAQAbAgEjAgEjAgELAgH7GgIAAB0PjgIAMFsBAdcXAQAjAgEbAgEjAgELAgH7GwIAABwPigIAMAsBAEsBAecXAQAbAgEbAgEjAgELAgH7GwIAABwPkAIAMAsFAEsBAacZAQArAQEbAgEbAgEjAgEjAgH7HAQAABoPjgIAMFsBAV8ZAQBzAQEbAgEbAgEjAgEjAgH7HQQAABkPigIAMAsBAFMBAR8ZAQCzAQEbAgEjAgEbAgEjAgH7HQQAABgPkAIAMAsFAFMBAd8bAQAbAgEbAgEbAgEjAgH7HgQAABc3jgIBMAsBASsCAd8bAQAbAgEbAgEbAgEjAgH7HwQAABYPigIAMBsBAQACCwcBCwIBIwIB3xsBABsCARsCARsCASMCAfsYBAAAAisEAAAWF4wCATAAAwsJAQsCASMCAZ8bAQA7AQETAgEbAgEbAgEbAgEjAgH7GQQAAAMjBgAAFQ+KAgAwAAQLDwALAQAjAQFnGwEAcwEBGwIBGwIBEwIBGwIBIwIB+xkEAAAEGwgAABUPigIAMAsBAAAECw8ACwEAGwEBNx0BAKMBARsCARsCARsCARMCAQsCAfscBwAABBsIAAAVD4wCADAABQsRAAsBABsBAdcfAQAbAgEbAgEbAgETAgEPlCkBSP8cmSkAAAAFCwoAABsPgAIAMAsBABsBAecfAQATAgEbAgEbAgEX9iQBSP8e/SQAAAAgD4oCADALAQAbAQGvHwEAKwEBEwIBGwIBEwIBCwIBH9YgAUgP0SABEP8eCwAAAB8PkAIAMAsFABsBAYcfAQBbAQETAgEbAgETAgELAgEXthwBSBexHAEQ/x8LAAAAHg+OAgAwOwEBPyEBAIsBARsCARMCARsCAReYGAFIF5EYARD/IAsAAAAdD4oCADALAQBLAQGvIwEAGwIBEwIBGwIBF/YTAUgX7xMBEP8gCwAAAB0PjAIAMAsBAEMBAb8lAQATAgETAgETAgEf2A8BSBfRDwEQ/yELAAAAHA+KAgAwCwEAOwEBjyUBACsBARMCARMCARsCAQsCAR+4CwFIF7ELARD/IQsAAAAcD4wCADALAQA7AQFfJwEAWwEBEwIBEwIBGwIBCwIBH5gHAUgXkQcBEP8iCwAAABsPigIAMAsBADMBAT8nAQCDAQETAgEbAgETAgELAgEf+AIBSBfxAgEQ/yILAAAAGE8TABgLAQAf2gEBAKsBARsCARMCARMCASelAQFIF64BARD/IwsAAAAYR7MEABgLAQC/+AUBABMBABMDARMCARMCASfFBQFIF84FARD/JAsAAAAXR9UIABifmgoBACsBARMCARMCARMCARMCASflCQFIF+4JARD/JAsAAAAXP/UMABh/vg4BAFMBARMCARMCARMCARMCASeFDgFIF44OARD/JAsAAAAYN5URABhX4BIBAHsBARMCARMCARMCAQsCAS+nEgFIF7ASARD/JQsAAAAXN7kVABgvghcBAKMBARMCARMCARsCAS/DFgFIF84WARD/JQsAAAAYJ9cZABgXphsBALMBARMBARsEARMCARMCAQ+1EAFAJ60KAUgX7hoBEP8mCwAAABcn+R0AGJ/EHwEAMwEBEwIBEwIBEwIBEwIBF7UQAEAf1Q4BSBeOHwEQ/ycLAAAAFSedIgAYh+gjAQBTAQETAgETAgETAgETAgEXtRAAQB/1EgFIF64jARD/JwsAAAAVJ8EmABhnjCgBAHMBARMCARMCARMCARMCAR+1EABAF5kXAUgXzicBEP8XCwAAAAGDAgAAEyflKgAYT7AsAQCTAQETAgETAgETAgETAgEftRAAQBe5GwFIF+4rARD/KAsAAAATJ4UvABgv0DABAJsBARsBARMEARMCARMCARMCAR+1EABAF9kfAUgXjjABEP8pCwAAABErIgALpAEAmwUBOwEBEwQBEwIBEwIBEwIBH7UQAEAX+SMBSBeuNAEQ/yoLAAAAECsgAIOiAQFTAQETAgETAgETAgETAgEPtRABQBsCABebKAFIF9A4ARD/KgsAAAAQIyAAa6YBAXMBARMCARMCARMCARMCAR/rPABIGwEBF+48ARD/KwsAAAAOKxwAS6YBAZMBARMCARMCARMCARMCAR+LQQBIEwEBH45BARD/JgsAAAABIwIAAA4rHAA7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';
  function vkMaps() {
    if (VK.maps) return VK.maps;
    const b64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/', lut = new Uint8Array(128);
    for (let i = 0; i < 64; i++) lut[b64.charCodeAt(i)] = i;
    const by = new Uint8Array(VK_MAP.length), n4 = VK_MAP.length; let nb = 0, acc = 0, bits = 0;
    for (let i = 0; i < n4; i++) { const ch = VK_MAP.charCodeAt(i); if (ch === 61) break; acc = ((acc << 6) | lut[ch]) & 0xffff; bits += 6; if (bits >= 8) { bits -= 8; by[nb++] = (acc >> bits) & 255; } }
    let p = 0; const vi = () => { let r = 0, s = 0, c; do { c = by[p++]; r |= (c & 127) << s; s += 7; } while (c & 128); return r; };
    const ST = [1, -1, 136, -136];
    VK.maps = VK_L.map(([w, h]) => {
      const n = w * h, I = new Int32Array(n).fill(-1), Sh = new Uint16Array(n); let q = 0, prev = 0, ps = 0, st = 1;
      while (q < n) {
        const c = by[p++];
        if (!c) { q += vi(); continue; }
        let ln = c >> 3; if (ln === 31) ln += vi();
        let i0 = prev + st;
        if (c & 2) { const z = vi(); i0 += (z & 1) ? -((z + 1) >> 1) : z >> 1; st = ST[by[p++]]; }
        if (c & 4) ps = vi();
        for (let j = 0; j < ln; j++) { I[q] = i0 + j * st; Sh[q++] = ps; }
        prev = i0 + (ln - 1) * st;
      }
      return { w, h, I, Sh };
    });
    return VK.maps;
  }
  const vkShade = (c, k) => k === 1 ? c : rgb((c & 255) * k, ((c >> 8) & 255) * k, ((c >> 16) & 255) * k);

  function buildValcor(A) {
    const W = 136, H = 216, d = A.data, M9 = vkMaps();
    const G = VK_G.map(v => v / 100);
    const Ls = M9.map(m => {
      const o = new Uint32Array(m.w * m.h);
      for (let i = 0; i < o.length; i++) {
        const s = m.I[i]; if (s < 0) continue;
        const c = d[s]; if ((c >>> 24) < 16) continue;
        const g = (m.Sh[i] >> 3) * 3;
        o[i] = g === 0 ? c : rgb((c & 255) * G[g], ((c >> 8) & 255) * G[g + 1], ((c >> 16) & 255) * G[g + 2]);
      }
      return o;
    });
    const [body, sw, fore, up, elb, fist, wisp] = Ls;
    const caps = [], head = [], T0 = M9[0].Sh;
    for (let i = 0; i < 70 * W; i++) {
      if (!body[i]) continue;
      const t = T0[i] & 7;
      if (t === 1) caps.push(i % W, (i / W) | 0, body[i]); else if (t === 4) head.push(i % W, (i / W) | 0, body[i]);
    }
    const part = (k, k1) => { const m = M9[k], o = Ls[k]; return { w: m.w, h: m.h, c: o, dim: k1 ? o.map(c => c ? vkShade(c, k1) : 0) : o }; };
    const outlined = !!(T.s_uknight && T.s_uknight.m53o);
    const parts = [{ side: -1, pix: [], px: 40, py: 88, minX: 0, minY: 0, maxX: 0, maxY: 0 }];
    for (let y = 82; y < 210; y++) for (let x = 30; x < 50; x++) { const c = d[y * W + x]; if ((c >>> 24) >= 128) parts[0].pix.push(x, y, (c | 0xff000000) >>> 0); }
    const base = new Uint32Array(W * H); for (let i = 0; i < W * H; i++) base[i] = (d[i] >>> 24) >= 16 ? d[i] : 0;
    return { vk: 1, torso: body, body, base, caps, head, sw, SW: 64, SH: 180, fore: part(2, 0.88), up: part(3, 0.8), elb: part(4, 0.88), fist: part(5, 0.92), wisp: part(6), ink2: d[VK_INK], outlined, parts };
  }

  // Key poses: [gripX, gripY, angle (0 = tip up, clockwise), leanX, crouch, fore (blade length scale)]
  const VK_REST = [50, 72, 180, 0, 0, 1];
  const VK_FAM = {
    // Overhead slam: hands high beside the helm, blade raised, then brought straight down.
    ov:  { u1: [36, 52, -28, -3, -1, 1], u2: [28, 30, -18, -4, -4, 1], s1: [36, 37, -58, -1, -1, 0.92], s2: [58, 80, -196, 4, 9, 1], s3: [60, 86, -204, 4, 14, 0.95], r1: [57, 86, -192, 2, 10, 0.93] },
    // Combo cleave: cocked above one shoulder, swept across to the opposite hip.
    swR: { u1: [38, 64, -36, -3, 1, 1], u2: [34, 58, -54, -7, 4, 1], s1: [44, 60, -98, -2, 3, 0.8], s2: [72, 76, -234, 5, 6, 0.95], s3: [78, 76, -252, 7, 7, 1], r1: [66, 84, -214, 3, 7, 1] },
    // Grave plunge: lifted point-down with elbows high, then driven into the ground.
    th:  { u1: [44, 62, 184, -1, -2, 1, 1], u2: [39, 52, 188, -3, -5, 1, 1], s1: [52, 60, 181, 0, 2, 1], s2: [58, 94, 180, 0, 12, 0.86], s3: [58, 100, 180, 0, 18, 0.8], r1: [56, 96, 181, 0, 14, 0.86] }
  };
  (function () {
    const m = {}, F = VK_FAM.swR; for (const k in F) { const p = F[k]; m[k] = [120 - p[0], p[1], -p[2], -p[3], p[4], p[5]]; } VK_FAM.swL = m;
  })();
  function vkPose(atk) {
    const fam = VK_FAM[atk.move] || VK_FAM.swR; // generic s51/r21/a frames use the cleave
    const mix = (a, b, t) => a.map((v, i) => i > 5 ? v : v + (b[i] - v) * t);
    const restNear = p => { const r = VK_REST.slice(); r[2] = p[2] < 0 ? -180 : 180; return r; };
    let f = atk.f === 'a1' ? 'u2' : atk.f === 'a2' ? 's2' : atk.f;
    if (fam[f]) return fam[f].slice();
    switch (f) {
      case 'u0': return mix(fam.u1, fam.u2, -0.35);
      case 'u15': return mix(fam.u1, fam.u2, 0.5);
      case 's12': { const p = mix(fam.s1, fam.s2, 0.5); if (Math.abs(fam.s2[2] - fam.s1[2]) > 150) p[5] = 0.7; return p; }
      case 's23': return mix(fam.s2, fam.s3, 0.5);
      case 'r0': return mix(fam.s3, fam.r1, 0.5);
      case 'r2': { const p = mix(fam.r1, restNear(fam.r1), 0.8); p[3] *= 0.3; p[4] *= 0.4; return p; }
    }
    return fam.u1.slice();
  }

  // Working canvas in base coordinates, offset by (PX, PY).
  function vkDraw(R, P) {
    const PX = 170, PY = 160, CW = 136 + 2 * PX, CH = 216 + PY + 30;
    const o = new Uint32Array(CW * CH);
    let bl = CW, br = -1, bt = CH, bb = -1;
    const mark = (x0, y0, x1, y1) => { if (x0 + PX < bl) bl = Math.max(0, x0 + PX); if (x1 + PX > br) br = Math.min(CW - 1, x1 + PX); if (y0 + PY < bt) bt = Math.max(0, y0 + PY); if (y1 + PY > bb) bb = Math.min(CH - 1, y1 + PY); };
    const bounds = () => {
      let l = CW, r = -1, t = CH, b = -1;
      for (let y = bt; y <= bb; y++) for (let x = bl; x <= br; x++) if ((o[y * CW + x] >>> 24) >= 16) { if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > b) b = y; }
      return { o, CW, PX, PY, l: l - PX, r: r - PX, t: t - PY, b: b - PY };
    };
    mark(-12, -10, 148, 216);
    const [gx0, gy0, ang, lean, crouch, fore] = P;
    const wx = y => { const t = Math.max(0, Math.min(1, (192 - y) / 150)); return t * t * (3 - 2 * t); };
    const DXR = new Int8Array(216); for (let y = 0; y < 70; y++) DXR[y] = Math.round(lean * wx(y));
    for (let y = 215; y >= -10; y--) {
      let sy = y >= 192 ? y : y - crouch <= 92 ? y - crouch : 192 - (192 - y) * 100 / (100 - crouch); sy = Math.round(sy);
      if (sy < 0 || sy >= 216) continue;
      const dx = Math.round(lean * wx(sy));
      const so = sy * 136, dO = (y + PY) * CW + dx + PX; for (let x = 0; x < 136; x++) { const c = R.body[so + x]; if (c) o[dO + x] = c; }
    }
    const BX = lean * wx(58), bx = x => x + BX, by = y => y + crouch;
    const gx = bx(gx0), gy = by(gy0);
    const rad = ang * Math.PI / 180, ux = Math.sin(rad), uy = -Math.cos(rad);
    const nx = -uy, ny = ux;

    // Rotated textured sprite: texel (cx, cy) lands on (x, y); +s axis points along (ax, ay).
    // stretch scales the s axis; sgn flips the n axis; thick scales n.
    const blit = (pt, C, cx, cy, x, y, ax, ay, stretch, sgn, thick, over) => {
      const w = pt.w, h = pt.h, is = 1 / stretch, it = sgn / thick;
      const mx = -ay, my = ax;
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (let k = 0; k < 4; k++) {
        const s = ((k & 1 ? w : 0) - cx) * stretch, n = ((k & 2 ? h : 0) - cy) * thick * sgn;
        const X = x + ax * s + mx * n, Y = y + ay * s + my * n;
        if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y;
      }
      x0 = Math.floor(x0) - 1; x1 = Math.ceil(x1) + 1; y0 = Math.floor(y0) - 1; y1 = Math.min(213, Math.ceil(y1) + 1);
      mark(x0, y0, x1, y1);
      for (let Y = y0; Y <= y1; Y++) {
        const py = Y + 0.5 - y, row = (Y + PY) * CW + PX;
        for (let X = x0; X <= x1; X++) {
          const px = X + 0.5 - x;
          const s = Math.floor(cx + (px * ax + py * ay) * is), n = Math.floor(cy + (px * mx + py * my) * it);
          if (s < 0 || n < 0 || s >= w || n >= h) continue;
          const c = C[n * w + s];
          if (c && (over || !o[row + X])) o[row + X] = c;
        }
      }
    };
    // limb: texel column a..b spans (x0,y0)->(x1,y1); lit (top) row faces up-left
    const litSign = (ax, ay) => ((-ay) * 0.45 + ax * -0.9) < 0 ? 1 : -1; // n = (-ay, ax) should point away from light
    const limb = (pt, C, s0, s1, A0, B0, thick) => {
      let dx = B0[0] - A0[0], dy = B0[1] - A0[1]; const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L;
      const sg = litSign(dx, dy);
      blit(pt, C, s0, 13, A0[0], A0[1], dx, dy, Math.max(0.5, L / (s1 - s0)), sg, thick, true);
      return [dx, dy, sg, L];
    };

    const F1 = [gx + ux * 6.5, gy + uy * 6.5], F0 = [gx - ux * 6.5, gy - uy * 6.5];
    const SL = [bx(28), by(55)], SR = [bx(91), by(55)];
    const d2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    const swap = d2(SL, F0) + d2(SR, F1) < d2(SL, F1) + d2(SR, F0);
    const hands = swap ? [F0, F1] : [F1, F0];
    const arm = (sh0, h, s) => {
      const reach = Math.max(0, -(h[0] - bx(60)) * s);
      const up = Math.max(0, sh0[1] - h[1]);
      const plunge = P[6] === 1 && reach > 6;
      const hy = h[1] - crouch;
      const sh = plunge ? [sh0[0] - s * 12, sh0[1] + 4] : [sh0[0] - s * Math.min(14, reach * 0.6 + 2), sh0[1] - Math.min(7, up * 0.35)];
      const dx0 = h[0] - sh[0], dy0 = h[1] - sh[1], D = Math.hypot(dx0, dy0) || 1, dx = dx0 / D, dy = dy0 / D;
      const rest = 29, len = Math.max(rest, D / 2 + 0.6);
      const bow = Math.min(Math.sqrt(Math.max(0, len * len - D * D / 4)), 15);
      let px = -dy, py = dx;
      const pref = plunge ? [0.2 * s, 1] : P[6] === 1 ? [s * 1.0, -0.15] : [s * 1.0, 0.8];
      if (px * pref[0] + py * pref[1] < 0) { px = -px; py = -py; }
      let e = [sh[0] + dx * D * 0.5 + px * bow, sh[1] + dy * D * 0.5 + py * bow];
      let high = 0;
      if (P[6] !== 1 && reach > 4 && hy < 62) {
        // Raised and crossing: bring the upper arm under the chin and bend up beside the helm.
        high = Math.min(1, (62 - hy) / 14) * Math.min(1, (reach - 4) / 8);
        const tgtE = [h[0] + s * 13, Math.max(h[1] + 25, by(58))];
        e = [e[0] + (tgtE[0] - e[0]) * high, e[1] + (tgtE[1] - e[1]) * high];
        sh[0] += (-s * 6) * high; sh[1] += (by(56) - sh[1]) * high;
      }
      if (P[6] !== 1 && reach <= 4 && hy < 46) { const w = Math.min(1, (46 - hy) / 12); e = [e[0] + (h[0] + s * 13 - e[0]) * w, e[1] + (Math.max(h[1] + 16, by(44)) - e[1]) * w]; }
      return { sh, e, reach, high, s };
    };
    const AR = [arm(SL, hands[0], -1), arm(SR, hands[1], 1)];
    const E = [AR[0].e, AR[1].e];
    const cdy = Math.round(crouch);
    const capDraw = () => { for (let i = 0; i < R.caps.length; i += 3) { const yy = R.caps[i + 1]; o[(yy + cdy + PY) * CW + R.caps[i] + DXR[yy] + PX] = R.caps[i + 2]; } };
    const headDraw = () => { for (let i = 0; i < R.head.length; i += 3) { const yy = R.head[i + 1]; o[(yy + cdy + PY) * CW + R.head[i] + DXR[yy] + PX] = R.head[i + 2]; } };
    // A high raised near arm lifts in front of its pauldron edge rather than hiding under it.
    const raised = i => P[6] !== 1 && (hands[i][1] - crouch) < 46 && AR[i].reach <= 4;
    for (let i = 0; i < 2; i++) if (!raised(i)) { const st = AR[i]; if (st.high > 0.3) limb(R.fore, R.fore.dim, 10, 44, st.sh, E[i], 0.95); else limb(R.up, R.up.dim, 6, 34, st.sh, E[i], 1.0); }
    capDraw();
    for (let i = 0; i < 2; i++) if (raised(i)) {
      const a = AR[i].sh, e = E[i];
      limb(R.up, R.up.c, 8, 34, [a[0] + AR[i].s * 2, a[1] + 3], e, 1.05);
    }
    const flip = ux > 0.2 || (Math.abs(ux) <= 0.2 && uy < 0) ? -1 : 1;
    const BV = 46, inv = 1 / fore;
    const ext = 150;
    const cxs = [gx + ux * ext, gx - ux * 30], cys = [gy + uy * ext, gy - uy * 30];
    const X0 = Math.floor(Math.min(...cxs) - 34), X1 = Math.ceil(Math.max(...cxs) + 34), Y0 = Math.floor(Math.min(...cys) - 34), Y1 = Math.ceil(Math.max(...cys) + 34);
    mark(X0, Y0, X1, Y1);
    const ya = Math.max(Y0, -PY), yb = Math.min(Y1, 213), SWB = R.sw, SWw = R.SW, SHh = R.SH;
    for (let y = ya; y <= yb; y++) {
      const py = y + 0.5 - gy;
      let xa = X0, xb = X1;
      if (Math.abs(nx) > 0.25) {
        const c0 = gx - 0.5 - (py * ny) / nx, w0 = 26 / Math.abs(nx);
        xa = Math.max(X0, Math.floor(c0 - w0)); xb = Math.min(X1, Math.ceil(c0 + w0));
      }
      for (let x = xa; x <= xb; x++) {
        const px = x + 0.5 - gx;
        let v = px * ux + py * uy; const u = (px * nx + py * ny) * flip;
        if (v > BV) v = BV + (v - BV) * inv;
        const su = Math.floor(u) + 32, sv = Math.floor(v) + 30;
        if (su < 0 || sv < 0 || su >= SWw || sv >= SHh) continue;
        const c = SWB[sv * SWw + su]; if (c) o[(y + PY) * CW + x + PX] = c;
      }
    }
    const order = AR[0].reach > AR[1].reach ? [0, 1] : [1, 0];
    for (let j = 0; j < 2; j++) {
      const i = order[j], e = E[i], h = hands[i], far = AR[i].reach > 8;
      let hx = e[0] - h[0], hy2 = e[1] - h[1]; const hl = Math.hypot(hx, hy2) || 1; hx /= hl; hy2 /= hl;
      const across = (hx * nx + hy2 * ny) >= 0 ? 1 : -1;
      let fx = nx * across + hx * 0.8, fy = ny * across + hy2 * 0.8; const fl = Math.hypot(fx, fy) || 1; fx /= fl; fy /= fl;
      blit(R.elb, far ? R.elb.dim : R.elb.c, 11, 11, e[0], e[1], 1, 0, 0.88, 1, 0.88, true);
      const [ax, ay, sg, L] = limb(R.fore, far && AR[i].high < 0.3 ? R.fore.dim : R.fore.c, 7, 45, e, [h[0] + fx * 6, h[1] + fy * 6], AR[i].high > 0.3 ? 1.0 : 1.05);
      if (P[6] !== 1 && j === 0 && AR[i].high > 0) headDraw();
      if (j === 1) blit(R.wisp, R.wisp.c, 2, 19, e[0], e[1], ax, ay, Math.max(0.8, Math.min(1.2, L / 28)), sg > 0 ? -1 : 1, 1, true);
      const vsg = litSign(fx, fy);
      blit(R.fist, far ? R.fist.dim : R.fist.c, 10.5, 11, h[0], h[1], fx, fy, 1, vsg, 0.92, true);
    }
    if (R.outlined) {
      const add = [];
      for (let yy = Math.max(1, bt - 1); yy <= Math.min(CH - 2, bb + 1); yy++) for (let i = yy * CW + Math.max(1, bl - 1), e2 = yy * CW + Math.min(CW - 2, br + 1); i <= e2; i++) if (!o[i] && (((o[i - 1] >>> 24) >= 200) || ((o[i + 1] >>> 24) >= 200) || ((o[i - CW] >>> 24) >= 200) || ((o[i + CW] >>> 24) >= 200))) add.push(i);
      for (const i of add) o[i] = 0xff140a12;
      bl = Math.max(0, bl - 1); bt = Math.max(0, bt - 1); br = Math.min(CW - 1, br + 1); bb = Math.min(CH - 1, bb + 1);
    }
    mark(Math.floor(gx) - 20, Math.floor(gy) - 20, Math.ceil(gx) + 20, Math.ceil(gy) + 20);
    return bounds();
  }

  function renderValcor(A, R, atk, fw, fh, ox, oy, keepTop, place) {
    const P = vkPose(atk);
    let F = vkDraw(R, P);
    let k = 1;
    const topMin = keepTop ? 2 : 1;
    if (place) {
      const nx = place.off.ox, ny = place.off.oy, g = v => v > 0 ? Math.ceil(v) : 0;
      const side = g(Math.max(3 - (F.l + nx), (F.r + nx) - (fw - 4)));
      const top = g(4 - (F.t + ny)), bottom = g((F.b + ny) - (fh - 3));
      const Ly = layout(place.tex, place.off, side, top, bottom);
      place.L = Ly; fw = Ly.w; fh = Ly.h; ox = Ly.ox; oy = Ly.oy;
    } else {
      // Fixed canvas: fold the swing in toward a guarded pose until it fits.
      const fits = G => G.l + ox >= 0 && G.t + oy >= Math.min(topMin, A.top + oy) && G.r + ox <= fw - 1 && G.b + oy <= fh - 1;
      if (!fits(F)) {
        const tgt = [60, 78, P[2] < 0 ? -180 : 180, 0, P[4] * 0.5, 0.8];
        for (const kk of [0.8, 0.62, 0.45, 0.3, 0.15, 0]) { k = kk; F = vkDraw(R, P.map((v, i) => tgt[i] + (v - tgt[i]) * kk)); if (fits(F)) break; }
      }
    }
    
    const out = new Uint32Array(fw * fh);
    for (let y = F.t; y <= F.b; y++) {
      const Y = y + oy; if (Y < 0 || Y >= fh) continue;
      const srow = (y + F.PY) * F.CW + F.PX;
      for (let x = F.l; x <= F.r; x++) { const c = F.o[srow + x], X = x + ox; if (c && X >= 0 && X < fw) out[Y * fw + X] = c; }
    }
    return out;
  }

  function renderRig(cfg, A, rig, atk, fw, fh, ox0, oy0, keepTop, place) {
    if (rig.vk) return renderValcor(A, rig, atk, fw, fh, ox0, oy0, keepTop, place);
    const P = stylePose(cfg.style, atk, cfg.highWep);
    const W = A.W, H = A.H;
    const primarySide = rig.parts[0] ? rig.parts[0].side : -1;

    // Compute best angle scale k and horizontal shift dxShift so ALL weapon pixels fit 100% inside [1..fw-2, topMin..fh-2]
    const topMin = keepTop ? 2 : 0;
    function measureBounds(k, dxShift) {
      let minX = fw, maxX = -1, minY = fh, maxY = -1;
      const lean = P.lean * k * primarySide * A.bw;
      const crouch = P.crouch * k * A.bh;
      for (let pi = 0; pi < rig.parts.length; pi++) {
        const pt = rig.parts[pi];
        const s = pt.side;
        const angEff = cfg.upWep ? (P.ang > 0 ? -P.ang * 0.58 : -P.ang) : P.ang; const rad = (angEff * k * s) * Math.PI / 180;
        const cs = Math.cos(rad), sn = Math.sin(rad);
        const pivotV = Math.max(0, Math.min(1, (A.bot - pt.py) / A.bh));
        const ptx = pt.px + lean * ss(0.15, 0.85, pivotV) + P.tx * k * s * A.bw + ox0 + dxShift;
        const pty = pt.py + crouch * 0.55 * ss(0.15, 0.85, pivotV) + P.ty * k * A.bh + oy0;
        const F = pt.fit || [pt.minX, pt.minY, pt.maxX, pt.maxY];
        const corners = [
          [F[0], F[1]], [F[2], F[1]], [F[0], F[3]], [F[2], F[3]]
        ];
        for (let ci = 0; ci < 4; ci++) {
          const rx = corners[ci][0] - pt.px, ry = corners[ci][1] - pt.py;
          const X = ptx + rx * cs - ry * sn;
          const Y = pty + rx * sn + ry * cs;
          if (X < minX) minX = X; if (X > maxX) maxX = X;
          if (Y < minY) minY = Y; if (Y > maxY) maxY = Y;
        }
      }
      return { minX, maxX, minY, maxY };
    }

    let bestK = 1.0, bestDx = 0;
    for (const tryK of [1.0, 0.88, 0.76, 0.64, 0.52, 0.40]) {
      const b0 = measureBounds(tryK, 0);
      let dx = 0;
      if (b0.minX < 2) dx = Math.min(2 - b0.minX, (fw - 3) - (ox0 + A.r));
      else if (b0.maxX > fw - 3) dx = Math.max((fw - 3) - b0.maxX, 2 - (ox0 + A.l));
      const b1 = measureBounds(tryK, dx);
      if (b1.minX >= 1 && b1.maxX <= fw - 2 && b1.minY >= topMin && b1.maxY <= fh - 2) {
        bestK = tryK; bestDx = Math.round(dx); break;
      }
      bestK = tryK; bestDx = Math.round(dx);
    }

    if (place) {
      // Keep the chosen amplitude, pin the body to its anchor, and make room for the weapon instead.
      const o = measureBounds(bestK, bestDx), ov = (b, w, h) => [1 - b.minX, b.maxX - (w - 2), topMin - b.minY, b.maxY - (h - 2)];
      const was = ov(o, fw, fh);
      place.fox = ox0; place.odx = bestDx; ox0 = place.off.ox; oy0 = place.off.oy; bestDx = 0;
      const now = ov(measureBounds(bestK, 0), fw, fh);
      const need = now.map((v, i) => Math.max(0, v - Math.max(0, was[i])));
      const g = need.map(v => v > 0 ? Math.ceil(v) + 1 : 0);
      // The leaning torso needs the same cover when the anchor itself moved sideways or down.
      const mvX = Math.abs(place.off.ox - (place.fox + place.odx)), bodyL = A.l + place.off.ox + Math.min(0, P.lean * bestK * primarySide * A.bw), bodyR = A.r + place.off.ox + Math.max(0, P.lean * bestK * primarySide * A.bw);
      if (mvX > 0) { if (bodyL < 0) g[0] = Math.max(g[0], Math.min(mvX, Math.ceil(-bodyL))); if (bodyR > fw - 1) g[1] = Math.max(g[1], Math.min(mvX, Math.ceil(bodyR - (fw - 1)))); }
      if (rig.cut) {
        // Refined limbs can reach further than the reference box: make room so nothing is clipped.
        const nx = place.off.ox, ny = place.off.oy, ln = P.lean * bestK * primarySide * A.bw, cr = P.crouch * bestK * A.bh;
        let l = A.l + nx + Math.min(0, ln), r = A.r + nx + Math.max(0, ln), t = A.top + ny + Math.min(0, cr * 0.55), b = A.bot + ny;
        for (const pt of rig.parts) {
          const s = pt.side, ae = cfg.upWep ? (P.ang > 0 ? -P.ang * 0.58 : -P.ang) : P.ang, rad = (ae * bestK * s) * Math.PI / 180, cs = Math.cos(rad), sn = Math.sin(rad);
          const u = ss(0.15, 0.85, Math.max(0, Math.min(1, (A.bot - pt.py) / A.bh)));
          const tx = pt.px + ln * u + P.tx * bestK * s * A.bw + nx, ty = pt.py + cr * 0.55 * u + P.ty * bestK * A.bh + ny;
          // Under a rotation the extremes of each row bound the whole row.
          const rim = pt.rim || (pt.rim = rowEnds(pt.pix));
          for (let i = 0; i < rim.length; i += 2) {
            const rx = rim[i] - pt.px, ry = rim[i + 1] - pt.py, X = tx + rx * cs - ry * sn, Y = ty + rx * sn + ry * cs;
            if (X < l) l = X; if (X > r) r = X; if (Y < t) t = Y; if (Y > b) b = Y;
          }
        }
        const need2 = [2 - l, r - (fw - 3), 3 - t, b - (fh - 3)].map(v => v > 1 ? Math.ceil(v) : 0);
        for (let i = 0; i < 4; i++) g[i] = Math.max(g[i], need2[i]);
      }
      const L = layout(place.tex, place.off, Math.max(g[0], g[1]), g[2], g[3]);
      place.L = L; fw = L.w; fh = L.h; ox0 = L.ox; oy0 = L.oy;
    }

    const out = new Uint32Array(fw * fh);
    const lean = P.lean * bestK * primarySide * A.bw;
    const crouch = P.crouch * bestK * A.bh;
    const ox = ox0 + bestDx, oy = oy0;

    // 1. Draw torso with smooth lean & crouch (feet firmly anchored at oy + A.bot!)
    const torso = rig.torso;
    for (let Y = 0; Y < fh; Y++) {
      const y = Y - oy;
      const v = Math.max(0, Math.min(1, (A.bot - y) / A.bh));
      const u = ss(0.15, 0.85, v);
      const sy = Math.round(y - crouch * 0.55 * u);
      if (sy < 0 || sy >= H) continue;
      const offS = sy * W, offD = Y * fw;
      const dxTorso = lean * u;
      const X1 = Math.min(fw, Math.ceil(ox + dxTorso + W) + 1);
      for (let X = Math.max(0, Math.floor(ox + dxTorso) - 1); X < X1; X++) {
        const sx = Math.round(X - ox - dxTorso);
        if (sx >= 0 && sx < W) {
          const c = torso[offS + sx];
          if ((c >>> 24) >= 16) out[offD + X] = c;
        }
      }
    }

    // 2. Draw clean tapered palette-matched shoulder bridge + rigid intact weapon/arm parts
    for (let pi = 0; pi < rig.parts.length; pi++) {
      const pt = rig.parts[pi];
      if (!pt.pix.length) continue;
      const s = pt.side;
      const angEff = cfg.upWep ? (P.ang > 0 ? -P.ang * 0.58 : -P.ang) : P.ang; const rad = (angEff * bestK * s) * Math.PI / 180;
      const cs = Math.cos(rad), sn = Math.sin(rad);
      const pivotV = Math.max(0, Math.min(1, (A.bot - pt.py) / A.bh));
      const uP = ss(0.15, 0.85, pivotV);
      let shX = pt.sx + lean * uP + ox;
      let shY = pt.sy + crouch * 0.55 * uP + oy;
      const dstPx = pt.px + lean * uP + P.tx * bestK * s * A.bw + ox;
      const dstPy = pt.py + crouch * 0.55 * uP + P.ty * bestK * A.bh + oy;

      let ex = dstPx, ey = dstPy;
      if (rig.cut) {
        // Run the bridge from solid body to solid limb; the limb's own transform is unchanged.
        const uR = ss(0.15, 0.85, Math.max(0, Math.min(1, (A.bot - pt.ry) / A.bh)));
        shX = pt.rx + lean * uR + ox; shY = pt.ry + crouch * 0.55 * uR + oy;
        const jx = pt.jx - pt.px, jy = pt.jy - pt.py; ex = dstPx + jx * cs - jy * sn; ey = dstPy + jx * sn + jy * cs;
      }
      // Tapered shoulder socket bridge (only when arm pulled slightly away from shoulder)
      const distSh = Math.hypot(ex - shX, ey - shY);
      const [br, bg, bb] = pt.col;
      const steps = Math.max(6, Math.ceil(distSh * 1.5));
      const radBridge = Math.max(3, Math.min(6, Math.round(A.bw * 0.036)));
      // Mask of bridge pixels, sized to the bridge only.
      const bx0m = Math.floor(Math.min(shX, ex)) - radBridge - 1, by0m = Math.floor(Math.min(shY, ey)) - radBridge - 1;
      const bmw = Math.ceil(Math.max(shX, ex)) + radBridge + 2 - bx0m;
      const bm = pt.sw ? new Uint8Array(bmw * (Math.ceil(Math.max(shY, ey)) + radBridge + 2 - by0m)) : null;
      for (let st = 0; st <= steps; st++) {
        const tt = st / steps;
        const bx = Math.round(shX + (ex - shX) * tt);
        const by = Math.round(shY + (ey - shY) * tt);
        for (let dy = -radBridge; dy <= radBridge; dy++) {
          const yy = by + dy;
          if (yy < topMin || yy >= fh) continue;
          for (let dx = -radBridge; dx <= radBridge; dx++) {
            if (dx * dx + dy * dy > radBridge * radBridge) continue;
            const xx = bx + dx;
            if (xx < 0 || xx >= fw) continue;
            const d2 = (dx * dx + dy * dy) / (radBridge * radBridge);
            if (pt.sw) {
              // Textured bridge: leaves body art underneath intact, fills only the gap.
              const o = yy * fw + xx, mo = (yy - by0m) * bmw + xx - bx0m;
              if ((out[o] >>> 24) >= 200 && (d2 > 0.65 || !bm[mo])) continue;
              const u = (xx - Math.round(shX) + 600) % 10, v = (yy - Math.round(shY) + 600) % 10;
              const c = pt.sw[(v < 6 ? v : 10 - v) * 6 + (u < 6 ? u : 10 - u)], k = d2 > 0.65 ? 0.62 : 0.92;
              out[o] = (255 << 24) | ((((c >> 16) & 255) * k | 0) << 16) | ((((c >> 8) & 255) * k | 0) << 8) | ((c & 255) * k | 0);
              bm[mo] = 1;
              continue;
            }
            const shade = d2 > 0.65 ? 0.58 : (dy < 0 ? 1.06 : 0.86);
            const r = Math.min(255, (br * shade) | 0);
            const g = Math.min(255, (bg * shade) | 0);
            const b = Math.min(255, (bb * shade) | 0);
            out[yy * fw + xx] = (255 << 24) | (b << 16) | (g << 8) | r;
          }
        }
      }

      // Inverse-mapped rigid rotation of the part so there are ZERO rotation pinholes!
      // Build part lookup grid on [minX..maxX, minY..maxY]
      const pw = pt.maxX - pt.minX + 1, ph2 = pt.maxY - pt.minY + 1;
      const pbuf = pt.pbuf || new Uint32Array(pw * ph2);
      if (!pt.pbuf) { pt.pbuf = pbuf; for (let i = 0; i < pt.pix.length; i += 3) {
        pbuf[(pt.pix[i + 1] - pt.minY) * pw + (pt.pix[i] - pt.minX)] = pt.pix[i + 2];
      } }
      // Compute destination bbox
      let dMinX = fw, dMaxX = -1, dMinY = fh, dMaxY = -1;
      const cs4 = [[pt.minX, pt.minY], [pt.maxX, pt.minY], [pt.minX, pt.maxY], [pt.maxX, pt.maxY]];
      for (let ci = 0; ci < 4; ci++) {
        const rx = cs4[ci][0] - pt.px, ry = cs4[ci][1] - pt.py;
        const X = dstPx + rx * cs - ry * sn;
        const Y = dstPy + rx * sn + ry * cs;
        if (X < dMinX) dMinX = X; if (X > dMaxX) dMaxX = X;
        if (Y < dMinY) dMinY = Y; if (Y > dMaxY) dMaxY = Y;
      }
      const x0 = Math.max(0, Math.floor(dMinX) - 1), x1 = Math.min(fw - 1, Math.ceil(dMaxX) + 1);
      const y0 = Math.max(topMin, Math.floor(dMinY) - 1), y1 = Math.min(fh - 1, Math.ceil(dMaxY) + 1);
      for (let Y = y0; Y <= y1; Y++) {
        const dy = Y - dstPy, offD = Y * fw;
        for (let X = x0; X <= x1; X++) {
          const dx = X - dstPx;
          const sx = Math.round(pt.px + dx * cs + dy * sn);
          const sy = Math.round(pt.py - dx * sn + dy * cs);
          if (sx >= pt.minX && sx <= pt.maxX && sy >= pt.minY && sy <= pt.maxY) {
            const c = pbuf[(sy - pt.minY) * pw + (sx - pt.minX)];
            if ((c >>> 24) >= 16) out[offD + X] = c;
          }
        }
      }
    }
    if (rig.cut) despeck(out, fw, fh, rig.tiny);
    return out;
  }

  // ---- Smooth whole-sprite warp (for winged flyers, quadruped pounce, wisps, maiden, scroll casters) ----
  const D = [0, 0];
  function poseForWarp(style, atk) {
    const ph = phaseOf(atk);
    const t = ph.t;
    if (style === 'winged') {
      if (ph.stage === 'u') return { lean: -0.05 * t, rear: 0.08 * t, crouch: 0, wingY: -0.18 * t, bob: -0.06 * t, spread: 0.08 * t };
      if (ph.stage === 's') return { lean: 0.09 * t, rear: -0.04 * t, crouch: 0.06 * t, wingY: 0.16 * t, bob: 0.05 * t, spread: -0.05 * t };
      return { lean: 0.03 * t, rear: 0, crouch: 0.02 * t, wingY: 0.05 * t, bob: 0.02 * t, spread: 0 };
    }
    if (style === 'pounce') {
      if (ph.stage === 'u') return { lean: -0.09 * t, rear: 0.04 * t, crouch: 0.09 * t, wingY: 0, bob: 0.02 * t, spread: -0.03 * t };
      if (ph.stage === 's') return { lean: 0.14 * t, rear: 0.05 * t, crouch: -0.03 * t, wingY: 0, bob: -0.05 * t, spread: 0.06 * t };
      return { lean: 0.04 * t, rear: 0, crouch: 0.03 * t, wingY: 0, bob: 0, spread: 0 };
    }
    if (style === 'wisp') {
      if (ph.stage === 'u') return { lean: -0.07 * t, rear: 0.06 * t, crouch: 0, wingY: 0, bob: -0.06 * t, spread: 0.05 * t };
      if (ph.stage === 's') return { lean: 0.11 * t, rear: 0, crouch: 0.04 * t, wingY: 0, bob: 0.03 * t, spread: 0.08 * t };
      return { lean: 0.03 * t, rear: 0, crouch: 0.01 * t, wingY: 0, bob: 0, spread: 0 };
    }
    if (style === 'maiden') {
      if (ph.stage === 'u') return { lean: -0.04 * t, rear: 0.04 * t, crouch: 0, wingY: 0, bob: 0, spread: 0.10 * t };
      if (ph.stage === 's') return { lean: 0.06 * t, rear: 0, crouch: 0.05 * t, wingY: 0, bob: 0, spread: -0.06 * t };
      return { lean: 0.02 * t, rear: 0, crouch: 0.02 * t, wingY: 0, bob: 0, spread: 0 };
    }
    // 'caster'
    if (ph.stage === 'u') return { lean: -0.05 * t, rear: 0.07 * t, crouch: -0.02 * t, wingY: 0, bob: -0.04 * t, spread: 0.06 * t };
    if (ph.stage === 's') return { lean: 0.08 * t, rear: -0.02 * t, crouch: 0.05 * t, wingY: 0, bob: 0.02 * t, spread: 0.04 * t };
    return { lean: 0.02 * t, rear: 0, crouch: 0.02 * t, wingY: 0, bob: 0, spread: 0 };
  }

  function dispWarp(A, P, x, y) {
    const v = Math.max(0, Math.min(1, (A.bot - y) / A.bh));
    const q = (x - A.cx) / (A.bw * 0.5);
    const upper = ss(0.18, 0.88, v), outer = Math.min(1, Math.abs(q));
    D[0] = P.lean * A.bw * upper + P.spread * A.bw * q * outer * upper;
    D[1] = -P.rear * A.bh * upper + P.crouch * A.bh * 0.55 * ss(0.12, 0.85, v) + P.wingY * A.bh * outer * outer * ss(0.18, 0.92, v) + P.bob * A.bh;
  }

  // Bounds of the warped silhouette in base coordinates, from every row and column extreme.
  function warpEnvelope(A, style, atk, P) {
    const key = 'warp:' + style + ':' + atk.f;
    if (A.env[key]) return A.env[key];
    if (!A.outline) {
      const W = A.W, d = A.data, pts = [], ct = new Int32Array(A.r + 1).fill(-1), cb = new Int32Array(A.r + 1).fill(-1);
      for (let y = A.top; y <= A.bot; y++) {
        let a = -1, b = -1;
        for (let x = A.l; x <= A.r; x++) if ((d[y * W + x] >>> 24) >= 16) {
          if (a < 0) a = x; b = x;
          if (ct[x] < 0) ct[x] = y; cb[x] = y;
        }
        if (a >= 0) pts.push(a, y, b, y);
      }
      for (let x = A.l; x <= A.r; x++) if (ct[x] >= 0) pts.push(x, ct[x], x, cb[x]);
      A.outline = Int32Array.from(pts);
    }
    const o = A.outline, E = { l: 1e9, t: 1e9, r: -1e9, b: -1e9 };
    for (let i = 0; i < o.length; i += 2) {
      dispWarp(A, P, o[i], o[i + 1]);
      const X = o[i] + D[0], Y = o[i + 1] + D[1];
      if (X < E.l) E.l = X; if (X > E.r) E.r = X; if (Y < E.t) E.t = Y; if (Y > E.b) E.b = Y;
    }
    return (A.env[key] = E);
  }

  function renderWarp(A, style, atk, fw, fh, ox, oy, keepTop, place) {
    const P0 = poseForWarp(style, atk);
    const scP = k => ({ lean: P0.lean * k, rear: P0.rear * k, crouch: P0.crouch * k, wingY: P0.wingY * k, bob: P0.bob * k, spread: P0.spread * k });
    const topMin = keepTop ? 2 : 0;
    function fits(k) {
      const S = scP(k), e = A.edge;
      for (let i = 0; i < e.length; i += 2) {
        dispWarp(A, S, e[i], e[i + 1]);
        const X = Math.round(e[i] + D[0] + ox), Y = Math.round(e[i + 1] + D[1] + oy);
        if (X < 1 || Y < topMin || X >= fw - 1 || Y >= fh - 1) return false;
      }
      return true;
    }
    let k = 1;
    // With f76 padding available the canvas grows to hold the full motion instead of shrinking it.
    if (!place && !fits(1)) { let lo = 0, hi = 1; for (let i = 0; i < 7; i++) { const m = (lo + hi) * 0.5; if (fits(m)) lo = m; else hi = m; } k = lo; }
    const S = scP(k), step = 4;
    if (place) {
      const E = warpEnvelope(A, style, atk, S), nx = place.off.ox, ny = place.off.oy;
      // One clear pixel at the sides and bottom, two on top (fndS56 treats rows 0-1 as clipped).
      const g = v => v > 0 ? Math.ceil(v) : 0;
      const side = g(Math.max(1 - Math.floor(E.l + nx), Math.ceil(E.r + nx) - (fw - 2)));
      const top = g(2 - Math.floor(E.t + ny)), bottom = g(Math.ceil(E.b + ny) - (fh - 2));
      const L = layout(place.tex, place.off, side, top, bottom);
      place.L = L; fw = L.w; fh = L.h; ox = L.ox; oy = L.oy;
    }
    const gw = Math.ceil((fw - 1) / step) + 1, gh = Math.ceil((fh - 1) / step) + 1;
    const gx = new Float32Array(gw * gh), gy = new Float32Array(gw * gh);
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
      const x = i * step - ox, y = j * step - oy;
      let sx = x, sy = y;
      for (let it = 0; it < 4; it++) { dispWarp(A, S, sx, sy); sx = x - D[0]; sy = y - D[1]; }
      gx[j * gw + i] = sx; gy[j * gw + i] = sy;
    }
    const out = new Uint32Array(fw * fh), W = A.W, H = A.H, src = A.data;
    for (let Y = 0; Y < fh; Y++) {
      const j = (Y / step) | 0, fy = (Y - j * step) / step, r0 = j * gw, r1 = (j + 1 < gh ? j + 1 : j) * gw;
      for (let X = 0; X < fw; X++) {
        const i = (X / step) | 0, fx = (X - i * step) / step, i1 = i + 1 < gw ? i + 1 : i;
        const a = r0 + i, b = r0 + i1, c = r1 + i, d = r1 + i1;
        const sx = Math.round((gx[a] + (gx[b] - gx[a]) * fx) * (1 - fy) + (gx[c] + (gx[d] - gx[c]) * fx) * fy);
        const sy = Math.round((gy[a] + (gy[b] - gy[a]) * fx) * (1 - fy) + (gy[c] + (gy[d] - gy[c]) * fx) * fy);
        if (sx >= 0 && sy >= 0 && sx < W && sy < H) out[Y * fw + X] = src[sy * W + sx];
      }
    }
    return out;
  }

  function rebuildAttack(spr, name, tex, atk) {
    const A = anatomy(spr);
    if (!A) return null;
    const c = copyOf(name, tex, A);
    if (c && !c.redo) return c;
    if (c) tex = c.redo;
    const cfg = TARGETS[spr];
    const off = c ? c.off : offsetOf(name, tex, A);
    const keepTop = topClear(tex);
    const place = off.live ? { tex, off, L: null } : null;
    const fit = place && cfg.mode !== 'warp' ? fitOffsetOf(name, tex, A) : off;
    const out = cfg.mode === 'warp'
      ? renderWarp(A, cfg.style, atk, tex.w, tex.h, fit.ox, fit.oy, keepTop, place)
      : renderRig(cfg, A, buildRig(spr, cfg, A), atk, tex.w, tex.h, fit.ox, fit.oy, keepTop, place);
    return emit(tex, A, place ? place.L : layout(tex, off, 0, 0, 0), out);
  }

  // ---- Hand-authored cape/weapon-safe Walk Cycles ----
  function dispWalk(A, wcfg, ph, x, y) {
    const u = (x - A.l) / A.bw;                             // 0 left .. 1 right
    const yn = (y - A.top) / A.bh;                          // 0 top .. 1 bottom
    const v = Math.max(0, Math.min(1, 1 - yn));             // 0 feet .. 1 head
    const q = (x - A.cx) / (A.bw * 0.5);
    const s = Math.sin(ph), c2 = Math.cos(2 * ph);

    if (wcfg === 'winged') {
      const outer = Math.min(1, Math.abs(q));
      const wingMask = outer * outer * ss(0.18, 0.90, v);
      D[0] = 0.03 * A.bw * Math.cos(ph) * q * outer;
      D[1] = -0.15 * A.bh * s * wingMask + 0.045 * A.bh * s;
      return;
    }
    if (wcfg === 'glide') {
      const hem = ss(0.70, 0.98, yn) * ss(0.14, 0.30, u) * ss(0.86, 0.70, u);
      D[0] = 0.038 * A.bw * Math.sin(ph + yn * 2.4) * hem;
      D[1] = 0.042 * A.bh * s;
      return;
    }
    if (wcfg === 'spider') {
      // Alternating leg groups across the full width; the body only bobs.
      const legZone = ss(0.42, 0.80, yn);
      const grp = Math.sin(u * Math.PI * 4) * (q < 0 ? 1 : -1);
      const ph2 = s * grp;
      D[0] = 0.045 * A.bw * ph2 * legZone;
      D[1] = -0.075 * A.bh * Math.max(0, ph2) * legZone - 0.025 * A.bh * (1 - c2) * 0.5 * (1 - legZone * 0.6);
      return;
    }
    if (wcfg === 'quad') {
      const legZone = ss(0.54, 0.88, yn);
      const front = ss(-0.12, 0.32, q), rear = ss(-0.12, 0.32, -q);
      const liftF = Math.max(0, s) * front, liftR = Math.max(0, -s) * rear;
      D[0] = (0.055 * A.bw * s * front - 0.055 * A.bw * s * rear) * legZone + 0.022 * A.bw * s * (1 - legZone);
      D[1] = -0.095 * A.bh * (liftF + liftR) * legZone - 0.020 * A.bh * (1 - c2) * 0.5 * (1 - legZone);
      return;
    }

    // Leg-only biped walk: ONLY pixels inside [xL0..xL1] or [xR0..xR1] below yHip step!
    // Capes, robes, banners & held weapons outside those bounds stay 100% rigid!
    const legs = Array.isArray(wcfg) ? wcfg : [0.22, 0.49, 0.51, 0.78, 0.60];
    const xL0 = legs[0], xL1 = legs[1], xR0 = legs[2], xR1 = legs[3], yHip = legs[4];
    const legY = ss(yHip, Math.min(0.95, yHip + 0.14), yn);
    const inL = ss(xL0 - 0.03, xL0 + 0.03, u) * (1 - ss(xL1 - 0.03, xL1 + 0.03, u));
    const inR = ss(xR0 - 0.03, xR0 + 0.03, u) * (1 - ss(xR1 - 0.03, xR1 + 0.03, u));
    const liftL = Math.max(0, s) * inL * legY;
    const liftR = Math.max(0, -s) * inR * legY;
    const upper = 1 - legY * Math.max(inL, inR);

    D[0] = (0.036 * A.bw * s * inL - 0.036 * A.bw * s * inR) * legY - 0.020 * A.bw * s * upper * ss(0.35, 0.85, v);
    D[1] = -0.088 * A.bh * (liftL + liftR) - 0.022 * A.bh * (1 - c2) * 0.5 * upper;
  }

  // Furthest extent of the whole walk cycle in base coordinates.
  function walkEnvelope(A, wcfg, n) {
    if (A.env[n]) return A.env[n];
    const E = { l: 0, t: 0, r: 0, b: 0 };
    E.l = A.l; E.r = A.r; E.t = A.top; E.b = A.bot;
    const W = A.W, d = A.data, pts = [];
    for (let y = A.top; y <= A.bot; y++) {
      let a = -1, b = -1;
      for (let x = A.l; x <= A.r; x++) if ((d[y * W + x] >>> 24) >= 16) { if (a < 0) a = x; b = x; }
      if (a >= 0 && ((y - A.top) % 2 === 0 || y === A.bot)) pts.push(a, y, b, y);
    }
    for (let x = A.l; x <= A.r; x += 2) {
      for (let y = A.top; y <= A.bot; y++) if ((d[y * W + x] >>> 24) >= 16) { pts.push(x, y); break; }
      for (let y = A.bot; y >= A.top; y--) if ((d[y * W + x] >>> 24) >= 16) { pts.push(x, y); break; }
    }
    const steps = n > 12 ? 12 : n;
    for (let k = 0; k < steps; k++) {
      const ph = k / steps * Math.PI * 2;
      for (let i = 0; i < pts.length; i += 2) {
        dispWalk(A, wcfg, ph, pts[i], pts[i + 1]);
        const X = pts[i] + D[0], Y = pts[i + 1] + D[1];
        if (X < E.l) E.l = X; if (X > E.r) E.r = X;
        if (Y < E.t) E.t = Y; if (Y > E.b) E.b = Y;
      }
    }
    return (A.env[n] = E);
  }

  function renderWalk(A, wcfg, ph, fw, fh, ox, oy) {
    const step = 4;
    const gw = Math.ceil((fw - 1) / step) + 1, gh = Math.ceil((fh - 1) / step) + 1;
    const gx = new Float32Array(gw * gh), gy = new Float32Array(gw * gh);
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
      const x = i * step - ox, y = j * step - oy;
      let sx = x, sy = y;
      for (let it = 0; it < 4; it++) { dispWalk(A, wcfg, ph, sx, sy); sx = x - D[0]; sy = y - D[1]; }
      gx[j * gw + i] = sx; gy[j * gw + i] = sy;
    }
    const out = new Uint32Array(fw * fh), W = A.W, H = A.H, src = A.data;
    for (let Y = 0; Y < fh; Y++) {
      const j = (Y / step) | 0, fy = (Y - j * step) / step, r0 = j * gw, r1 = (j + 1 < gh ? j + 1 : j) * gw;
      for (let X = 0; X < fw; X++) {
        const i = (X / step) | 0, fx = (X - i * step) / step, i1 = i + 1 < gw ? i + 1 : i;
        const a = r0 + i, b = r0 + i1, c = r1 + i, d = r1 + i1;
        const sx = Math.round((gx[a] + (gx[b] - gx[a]) * fx) * (1 - fy) + (gx[c] + (gx[d] - gx[c]) * fx) * fy);
        const sy = Math.round((gy[a] + (gy[b] - gy[a]) * fx) * (1 - fy) + (gy[c] + (gy[d] - gy[c]) * fx) * fy);
        if (sx >= 0 && sy >= 0 && sx < W && sy < H) out[Y * fw + X] = src[sy * W + sx];
      }
    }
    return out;
  }

  function clearCaches(name) {
    try { if (typeof SPANS !== 'undefined') delete SPANS[name]; } catch (e) { }
    try { if (typeof CORE !== 'undefined') delete CORE[name]; } catch (e) { }
    try { if (Engine.masks) delete Engine.masks[name]; } catch (e) { }
  }

  function fixWalkValue(name, tex) {
    const wk = walkOf(name);
    if (!wk || !tex || !tex.d || tex.f79 === 3 || tex.w < 2) return tex;
    const A = anatomy(wk.spr);
    if (!A) return tex;
    try {
      let r = copyOf(name, tex, A), inherited = null;
      if (r && r.redo) { tex = r.redo; inherited = r.off; r = null; }
      if (!r) {
        const wcfg = WALK_CFG[wk.spr] || null;
        const ph = (wk.idx / Math.max(1, wk.n)) * Math.PI * 2;
        const off = inherited || offsetOf(name, tex, A);
        const E = walkEnvelope(A, wcfg, Math.max(1, wk.n));
        // Add room only where the motion would push pixels that started inside off the canvas.
        const grow = (o, n) => { const v = Math.ceil(n - 0.01) - Math.max(0, Math.round(o)); return v > 0 ? v + 1 : 0; };
        const gl = grow(-(A.l + off.ox), -(E.l + off.ox)), gr = grow(A.r + off.ox - (tex.w - 1), E.r + off.ox - (tex.w - 1));
        const gt = grow(-(A.top + off.oy), -(E.t + off.oy)), gb = grow(A.bot + off.oy - (tex.h - 1), E.b + off.oy - (tex.h - 1));
        const L = layout(tex, off, Math.max(gl, gr), gt, gb);
        r = emit(tex, A, L, renderWalk(A, wcfg, ph, L.w, L.h, L.ox, L.oy));
      }
      clearCaches(name);
      M.fixed.push(name);
      return r;
    } catch (e) { fail('walk ' + name, e); return tex; }
  }

  let busy = false;
  function fixValue(name, tex) {
    if (!tex || !tex.d || tex.f79 === 3 || tex.w < 2) return tex;
    const spr = targetOf(name);
    if (spr) {
      const atk = attackOf(name, spr);
      if (atk) {
        try {
          const r = rebuildAttack(spr, name, tex, atk);
          if (!r) return tex;
          clearCaches(name);
          M.fixed.push(name);
          return r;
        } catch (e) { fail(name, e); return tex; }
      }
    }
    return fixWalkValue(name, tex);
  }

  const odp = Object.defineProperty;
  function store(name, value) {
    busy = true;
    try { odp(T, name, { value, writable: true, enumerable: true, configurable: true }); }
    finally { busy = false; }
  }
  function afterWrite(name) {
    if (busy) return;
    let t; try { t = T[name]; } catch (e) { return; }
    if (!t || !t.d || t.f79 === 3) return;
    const r = fixValue(name, t);
    if (r !== t) store(name, r);
  }
  function scan() {
    const t0 = performance.now();
    M.passes++;
    for (const name of Object.keys(T)) {
      if (!targetOf(name) && !walkOf(name)) continue;
      let t; try { t = T[name]; } catch (e) { continue; }
      if (!t || !t.d || t.f79 === 3) continue;
      const r = fixValue(name, t);
      if (r !== t) store(name, r);
    }
    M.ms += performance.now() - t0;
  }

  try {
    Object.defineProperty = function (obj, prop, desc) {
      if (!busy && obj === T && desc && (targetOf(prop) || walkOf(prop))) {
        try {
          if (typeof desc.set === 'function' || typeof desc.get === 'function') {
            const g = desc.get, s = desc.set, d2 = Object.assign({}, desc);
            if (typeof g === 'function') {
              d2.get = function () {
                const v = g.call(this);
                if (!busy && v && v.d && v.f79 !== 3) {
                  const r = fixValue(prop, v);
                  if (r !== v) { store(prop, r); return r; }
                }
                return v;
              };
            }
            if (typeof s === 'function') d2.set = function (v) { s.call(this, v); afterWrite(prop); };
            desc = d2;
          } else if ('value' in desc && desc.value && desc.value.d) {
            const r = fixValue(prop, desc.value);
            if (r !== desc.value) desc = Object.assign({}, desc, { value: r });
          }
        } catch (e) { fail('define ' + prop, e); }
      }
      return odp.call(Object, obj, prop, desc);
    };
  } catch (e) { fail('hook', e); }

  scan();
  M.scan = scan;
  M.TARGETS = TARGETS;
})();
