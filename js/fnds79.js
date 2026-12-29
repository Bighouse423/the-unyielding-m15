// ===== fndS79d: Hand-authored per-character polygon rigs for attacks & cape/weapon-safe walks =====
// Visual-only texture bake at load/bake time. Zero per-frame cost. ?fndS79=0 disables.
// Leaves s_vknight attacks & walks untouched, and leaves s_spider to fndS78a.
(function () {
  'use strict';
  const Q = new URLSearchParams(location.search);
  const M = window.FNDS79 = { v: 'fndS79d', on: Q.get('fndS79') !== '0', fixed: [], skipped: [], err: [], ms: 0, passes: 0 };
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
      mode: 'rig', upWep: 1, style: 'flail', body: [0.18, 0.72, 0.16, 0.98],
      parts: [
        { side: 1, p: [0.68, 0.32], sh: [0.62, 0.30], poly: [[0.64, 0.00], [1.00, 0.00], [1.00, 0.52], [0.66, 0.52]] }
      ]
    },
    s_m38bellringer: { mode: 'warp', style: 'caster' },
    s_m13stalker: {
      mode: 'rig', style: 'claw', body: [0.26, 0.76, 0.08, 0.98],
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
    if ((m = /^(?:r21|r24)[wg](\d+)$/.exec(first))) return { spr, idx: +m[1], n: 12 };
    if ((m = /^w(\d+)$/.exec(first))) return { spr, idx: (+m[1]) - 1, n: 2 };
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
  function anatomy(spr) {
    if (ANAT[spr]) return ANAT[spr];
    const base = T[spr];
    if (!base || !base.d || base.w < 4 || base.h < 4) return null;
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
    return (ANAT[spr] = { W, H, data: d, l, r, top, bot, bw, bh, cx, edge });
  }

  function offsetOf(name, tex, A) {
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

  function topClear(tex) {
    const fw = tex.w, d = tex.d;
    for (let x = 0; x < fw; x++) if ((d[x] >>> 24) >= 16) return false;
    return true;
  }

  // ---- Build hand-authored rigid-part rig + local-color body-only inpaint (ZERO mirror cloning!) ----
  const RIGS = Object.create(null);
  function buildRig(spr, cfg, A) {
    if (RIGS[spr]) return RIGS[spr];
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
      for (let y = A.top; y <= A.bot; y++) {
        const off = y * W;
        for (let x = A.l; x <= A.r; x++) {
          const idx = off + x;
          if ((d[idx] >>> 24) < 16 || lab[idx]) continue;
          if (pointInPoly(x, y, polyPx)) {
            lab[idx] = pi + 1;
            const c = d[idx];
            pix.push(x, y, c);
            if (x < minX) minX = x; if (x > maxX) maxX = x;
            if (y < minY) minY = y; if (y > maxY) maxY = y;
            if (Math.hypot(x - px, y - py) <= 14) {
              sumR += c & 255; sumG += (c >> 8) & 255; sumB += (c >> 16) & 255; cntCol++;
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
            const cur = q[qi], cx = cur % W, cy = (cur / W) | 0;
            for (let dy = -2; dy <= 2; dy++) {
              const ny = cy + dy; if (ny < A.top || ny > A.bot) continue;
              const ro = ny * W;
              for (let dx = -2; dx <= 2; dx++) {
                const nx = cx + dx; if (nx < A.l || nx > A.r) continue;
                const ni = ro + nx;
                if (!vis[ni] && lab[ni] === pid) { vis[ni] = 1; q.push(ni); }
              }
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
        col: [br, bg, bb]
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

  function renderRig(cfg, A, rig, atk, fw, fh, ox0, oy0, keepTop) {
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
        const corners = [
          [pt.minX, pt.minY], [pt.maxX, pt.minY], [pt.minX, pt.maxY], [pt.maxX, pt.maxY]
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
      for (let X = 0; X < fw; X++) {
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
      const shX = pt.sx + lean * uP + ox;
      const shY = pt.sy + crouch * 0.55 * uP + oy;
      const dstPx = pt.px + lean * uP + P.tx * bestK * s * A.bw + ox;
      const dstPy = pt.py + crouch * 0.55 * uP + P.ty * bestK * A.bh + oy;

      // Tapered shoulder socket bridge (only when arm pulled slightly away from shoulder)
      const distSh = Math.hypot(dstPx - shX, dstPy - shY);
      const [br, bg, bb] = pt.col;
      const steps = Math.max(6, Math.ceil(distSh * 1.5));
      const radBridge = Math.max(3, Math.min(6, Math.round(A.bw * 0.036)));
      for (let st = 0; st <= steps; st++) {
        const tt = st / steps;
        const bx = Math.round(shX + (dstPx - shX) * tt);
        const by = Math.round(shY + (dstPy - shY) * tt);
        for (let dy = -radBridge; dy <= radBridge; dy++) {
          const yy = by + dy;
          if (yy < topMin || yy >= fh) continue;
          for (let dx = -radBridge; dx <= radBridge; dx++) {
            if (dx * dx + dy * dy > radBridge * radBridge) continue;
            const xx = bx + dx;
            if (xx < 0 || xx >= fw) continue;
            const d2 = (dx * dx + dy * dy) / (radBridge * radBridge);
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
      const pbuf = new Uint32Array(pw * ph2);
      for (let i = 0; i < pt.pix.length; i += 3) {
        pbuf[(pt.pix[i + 1] - pt.minY) * pw + (pt.pix[i] - pt.minX)] = pt.pix[i + 2];
      }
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

  function renderWarp(A, style, atk, fw, fh, ox, oy, keepTop) {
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
    if (!fits(1)) { let lo = 0, hi = 1; for (let i = 0; i < 7; i++) { const m = (lo + hi) * 0.5; if (fits(m)) lo = m; else hi = m; } k = lo; }
    const S = scP(k), step = 4;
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
    const cfg = TARGETS[spr];
    const off = offsetOf(name, tex, A);
    const keepTop = topClear(tex);
    const out = cfg.mode === 'warp'
      ? renderWarp(A, cfg.style, atk, tex.w, tex.h, off.ox, off.oy, keepTop)
      : renderRig(cfg, A, buildRig(spr, cfg, A), atk, tex.w, tex.h, off.ox, off.oy, keepTop);
    return Object.assign({}, tex, { d: out, f79: 3 });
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

  function fixWalkValue(name, tex) {
    const wk = walkOf(name);
    if (!wk || !tex || !tex.d || tex.f79 === 3 || tex.w < 2) return tex;
    const A = anatomy(wk.spr);
    if (!A) return tex;
    try {
      const wcfg = WALK_CFG[wk.spr] || null;
      const ph = (wk.idx / Math.max(1, wk.n)) * Math.PI * 2;
      const off = offsetOf(name, tex, A);
      const out = renderWalk(A, wcfg, ph, tex.w, tex.h, off.ox, off.oy);
      try { if (Engine.masks) delete Engine.masks[name]; } catch (e) { }
      M.fixed.push(name);
      return Object.assign({}, tex, { d: out, f79: 3 });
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
          try { if (Engine.masks) delete Engine.masks[name]; } catch (e) { }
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
