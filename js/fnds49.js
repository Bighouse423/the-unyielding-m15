// ===== fndS49a: Must-Buy Fun, Telegraphed Enemy Lunge-Grabs, Gothic Style Rank, Tighter GFX & Full-Game Weight =====
// Switches: ?fndS49=0 (all off), ?fndS49grab=0, ?fndS49style=0, ?fndS49gfx=0, ?fndS49full=0
(function () {
  'use strict';
  const Q = location.search || '';
  const off = (k) => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const ON = !off('fndS49');
  const CFG = {
    grab: ON && !off('fndS49grab'),
    style: ON && !off('fndS49style'),
    gfx: ON && !off('fndS49gfx'),
    full: ON && !off('fndS49full'),
  };
  const IS_GOD = /[?&]god=1(&|$)/.test(Q);
  const PROF = (() => { const m = /[?&]profile=([^&]+)/.exec(Q); return m ? m[1] : 'default'; })();
  const LKEY = 'tu_fnd49_ledger_' + PROF;

  // Deterministic local PRNG so we never perturb game's seeded RNG (samemap 0/50 drift)
  let _rng = 0x5f49a31d;
  function rnd() { _rng = (_rng * 1664525 + 1013904223) >>> 0; return _rng / 4294967296; }

  const M = window.FNDS49 = {
    on: ON,
    cfg: CFG,
    ver: 'fndS49a',
    grab: null,
    style: null,
    ledger: null,
    testGrab: null,
    testBreak: null,
    testStyle: null,
    testClear: null,
    testLedger: null,
  };
  if (!ON) return;

  // ---------- Persistent Career Ledger ----------
  function defaultLedger() {
    return {
      kills: 0, bosses: 0, parries: 0, grabBreaks: 0, secrets: 0, stages: 0,
      peakStyle: 0, grades: {},
    };
  }
  function loadLedger() {
    try {
      const raw = localStorage.getItem(LKEY);
      if (raw) return Object.assign(defaultLedger(), JSON.parse(raw));
    } catch (e) {}
    return defaultLedger();
  }
  function saveLedger(L) {
    try { localStorage.setItem(LKEY, JSON.stringify(L)); } catch (e) {}
  }
  const LEDGER = loadLedger();
  M.ledger = LEDGER;

  // ---------- Pillar 1: Telegraphed Enemy Lunge-Grabs + Mash-to-Break-Free ----------
  const GRAB_TYPES = new Set([
    'fzombie', 'zombie', 'hellhound', 'spiderling', 'skeleton',
    'm20ghoul', 'm20thrall', 'm20leech', 'ghoul', 'hound', 'stalker',
  ]);
  const GRAB = {
    active: false,
    enemy: null,
    prog: 0,          // 0..100
    t: 0,             // elapsed in grab
    maxT: 2.45,       // escape window
    cd: 6.0,          // global cooldown before next grab
    mashFlash: 0,
    shoveRing: 0,     // 0..1 expanding shockwave after rip-free
    tel: null,        // { enemy, t, dur } active telegraph
    padPrevSq: false,
    lastEnemyName: '',
  };
  M.grab = GRAB;

  function canGrabNow() {
    if (!CFG.grab || typeof G === 'undefined' || typeof P === 'undefined' || typeof LEVEL === 'undefined') return false;
    if (G.state !== 'play' || G.paused || P.hp <= 0) return false;
    if ((typeof RUN !== 'undefined' && RUN.hub) || LEVEL.kind === 'hub') return false;
    if (P.latch || P.finisher) return false;
    return true;
  }

  function isGrabber(e) {
    if (!e || !e.alive || e.dead || e.hidden || e.frozen) return false;
    const d = e.d;
    if (!d || d.boss || d.ranged || d.fly) return false;
    if (e.stagger > 0 || e.downT > 0 || e.freezeT > 0 || e.stun > 0) return false;
    return GRAB_TYPES.has(e.type) || (d.lunge && d.lunge > 0);
  }

  function triggerGrab(e) {
    GRAB.active = true;
    GRAB.enemy = e;
    GRAB.prog = 10;
    GRAB.t = 0;
    GRAB.maxT = 2.45;
    GRAB.mashFlash = 0.6;
    GRAB.tel = null;
    GRAB.lastEnemyName = (e && e.d && e.d.name) ? String(e.d.name).replace(/^a |^an /i, '').toUpperCase() : 'FIEND';
    if (e) { e.atk = null; e.state = 'chase'; e.st = 0; }
    if (typeof G !== 'undefined') { G.shake = Math.max(G.shake || 0, 5); G.flashR = Math.max(G.flashR || 0, 0.35); }
    if (typeof SFX !== 'undefined' && SFX.play) { try { SFX.play('screech', 0.72); } catch (er) {} }
    if (typeof rumbleFx === 'function') { try { rumbleFx('hit'); } catch (er) {} }
  }

  function doMash() {
    if (!GRAB.active) return;
    GRAB.prog = Math.min(100, GRAB.prog + 16.5);
    GRAB.mashFlash = 1.0;
    if (typeof G !== 'undefined') G.shake = Math.max(G.shake || 0, 2.2);
    if (typeof SFX !== 'undefined' && SFX.play) { try { SFX.play('block', 0.42); } catch (er) {} }
    spawnHudSparks(240 + (rnd() - 0.5) * 70, 144, 3, '#ffd860');
    if (GRAB.prog >= 100) completeGrabBreak();
  }

  function completeGrabBreak() {
    const e = GRAB.enemy;
    GRAB.active = false;
    GRAB.enemy = null;
    GRAB.cd = 14.0;
    GRAB.shoveRing = 1.0;
    if (typeof P !== 'undefined') {
      P.iframes = Math.max(P.iframes || 0, 0.65);
      P.kick = -4;
    }
    if (typeof G !== 'undefined') {
      G.shake = Math.max(G.shake || 0, 7.5);
      G.hitstop = Math.max(G.hitstop || 0, 0.055);
      G.flashG = Math.max(G.flashG || 0, 0.45);
      if (typeof sparks === 'function' && typeof P !== 'undefined') {
        sparks(P.x + Math.cos(P.ang) * 0.8, P.y + Math.sin(P.ang) * 0.8, P.z + 1.0, 28);
      }
      if (G.enemies && typeof P !== 'undefined') {
        for (let i = 0; i < G.enemies.length; i++) {
          const o = G.enemies[i];
          if (!o || !o.alive || (o.d && o.d.boss)) continue;
          const dx = o.x - P.x, dy = o.y - P.y, dist = Math.hypot(dx, dy);
          if (o === e || dist < 3.4) {
            const nx = dist > 0.01 ? dx / dist : Math.cos(P.ang);
            const ny = dist > 0.01 ? dy / dist : Math.sin(P.ang);
            const push = o === e ? 13.5 : 8.5;
            o.kbx = (o.kbx || 0) + nx * push;
            o.kby = (o.kby || 0) + ny * push;
            o.stagger = Math.max(o.stagger || 0, o === e ? 2.1 : 1.3);
            o.state = 'stagger'; o.st = 0; o.atk = null;
            o.flash = 1;
          }
        }
      }
    }
    if (typeof SFX !== 'undefined' && SFX.play) {
      try { SFX.play('parry', 0.85); SFX.play('gib', 0.45); } catch (er) {}
    }
    if (typeof rumbleFx === 'function') { try { rumbleFx('parry'); } catch (er) {} }
    spawnHudSparks(240, 130, 10, '#ffe878');
    addStyle(28, 'GRAB BREAK!', 'grab_break', '#ffe878');
    STAGE_STATS.grabBreaks++;
    LEDGER.grabBreaks++;
    saveLedger(LEDGER);
  }

  function failGrab() {
    const e = GRAB.enemy;
    GRAB.active = false;
    GRAB.enemy = null;
    GRAB.cd = 14.0;
    if (e && e.alive) {
      const dx = e.x - P.x, dy = e.y - P.y, dist = Math.hypot(dx, dy) || 1;
      e.kbx = (e.kbx || 0) + (dx / dist) * 7.0;
      e.kby = (e.kby || 0) + (dy / dist) * 7.0;
      e.stagger = 0.45; e.state = 'recover'; e.st = 0;
    }
    if (typeof P !== 'undefined' && P.hp > 0) {
      const raw = Math.max(12, Math.round(((e && e.d && e.d.dmg) || 12) * 1.15));
      const fair = P.hp > 18 ? Math.min(raw, P.hp - 6) : raw;
      if (typeof hurtPlayer === 'function') {
        hurtPlayer(fair, e ? e.x : P.x, e ? e.y : P.y, { src: e, unblockable: true, noparry: true, nopd: true });
      }
    }
  }

  // Input listeners for mash-to-break-free + Pause Career Ledger toggle ('L')
  let LEDGER_OPEN = false; Object.defineProperty(M, 'ledgerOpen', { get: () => LEDGER_OPEN });
  window.addEventListener('keydown', (ev) => {
    if (ev.repeat) return;
    if (CFG.grab && GRAB.active && typeof G !== 'undefined' && G.state === 'play' && !G.paused) {
      if (ev.code === 'KeyE' || ev.code === 'Space' || ev.code === 'KeyF' || ev.code === 'KeyJ' || ev.code === 'Enter') {
        doMash();
      }
    }
    if (CFG.full && typeof G !== 'undefined' && G.paused && G.state === 'play') {
      if (ev.code === 'KeyL') {
        LEDGER_OPEN = !LEDGER_OPEN;
        if (typeof SFX !== 'undefined' && SFX.play) { try { SFX.play('glint', 0.35); } catch (er) {} }
      } else if (ev.code === 'Escape' && LEDGER_OPEN) {
        LEDGER_OPEN = false;
      }
    }
  });
  window.addEventListener('mousedown', (ev) => {
    if (ev.button !== 0) return;
    if (CFG.grab && GRAB.active && typeof G !== 'undefined' && G.state === 'play' && !G.paused) {
      doMash();
    }
  });

  // ---------- Pillar 2: Gothic Style Rank & Kinetic Combat Juice ----------
  const RANKS = [
    { min: 0,   key: '',   name: '',           col: '#9080a0', bg: 'rgba(20,10,28,0.0)' },
    { min: 10,  key: 'D',  name: 'DREAD',      col: '#c8b8d8', bg: 'rgba(22,12,32,0.82)' },
    { min: 25,  key: 'C',  name: 'CRUEL',      col: '#68ccff', bg: 'rgba(12,20,36,0.84)' },
    { min: 43,  key: 'B',  name: 'BRUTAL',     col: '#78f29c', bg: 'rgba(10,28,22,0.84)' },
    { min: 63,  key: 'A',  name: 'ABYSSAL',    col: '#ffb040', bg: 'rgba(36,18,8,0.86)' },
    { min: 83,  key: 'S',  name: 'SOVEREIGN',  col: '#ff4868', bg: 'rgba(42,8,16,0.88)' },
    { min: 100, key: 'SS', name: 'UNYIELDING', col: '#ffe878', bg: 'rgba(44,28,6,0.92)' },
  ];

  const STYLE = {
    pts: 0,
    rankIdx: 0,
    alpha: 0,
    pop: 0,
    feedTxt: '',
    feedCol: '#ffe878',
    feedT: 0,
    lastTag: '',
    repeat: 0,
    lastKillT: -99,
    multiCount: 0,
    peakIdx: 0,
    combatHold: 0,
  };
  M.style = STYLE;

  function calcRankIdx(pts) {
    let idx = 0;
    for (let i = RANKS.length - 1; i >= 1; i--) {
      if (pts >= RANKS[i].min) { idx = i; break; }
    }
    return idx;
  }

  function addStyle(amount, label, tag, col) {
    if (!CFG.style) return;
    let mul = 1.0;
    if (tag && tag === STYLE.lastTag) {
      STYLE.repeat++;
      mul = Math.max(0.45, 1.0 - STYLE.repeat * 0.22);
    } else {
      STYLE.lastTag = tag || '';
      STYLE.repeat = 0;
    }
    const prevIdx = STYLE.rankIdx;
    STYLE.pts = Math.min(125, STYLE.pts + amount * mul);
    STYLE.rankIdx = calcRankIdx(STYLE.pts);
    STYLE.combatHold = 3.2;
    STYLE.pop = 1.0;
    if (label) {
      STYLE.feedTxt = label;
      STYLE.feedCol = col || RANKS[STYLE.rankIdx].col || '#ffe878';
      STYLE.feedT = 2.0;
    }
    if (STYLE.rankIdx > STAGE_STATS.peakStyle) STAGE_STATS.peakStyle = STYLE.rankIdx;
    if (STYLE.rankIdx > STYLE.peakIdx) STYLE.peakIdx = STYLE.rankIdx;
    if (STYLE.rankIdx > LEDGER.peakStyle) { LEDGER.peakStyle = STYLE.rankIdx; saveLedger(LEDGER); }
    if (STYLE.rankIdx > prevIdx && STYLE.rankIdx >= 4) {
      if (typeof SFX !== 'undefined' && SFX.play) { try { SFX.play('glint', 0.34); } catch (er) {} }
      spawnHudSparks(436, 120, 6, RANKS[STYLE.rankIdx].col);
    }
  }

  function dropStyle(amount) {
    if (!CFG.style) return;
    STYLE.pts = Math.max(0, STYLE.pts - amount);
    STYLE.rankIdx = calcRankIdx(STYLE.pts);
  }

  // ---------- Pre-allocated Zero-Allocation Visual Pools (Pillar 2 & 3) ----------
  const EMBER_N = 16;
  const EMBERS = [];
  for (let i = 0; i < EMBER_N; i++) {
    EMBERS.push({
      x: rnd() * 480,
      y: rnd() * 230,
      vx: (rnd() - 0.5) * 9,
      vy: -(4 + rnd() * 11),
      sz: rnd() < 0.35 ? 2 : 1,
      ph: rnd() * 6.28,
      warm: rnd() < 0.68,
    });
  }

  const SPARK_N = 12;
  const HSPARKS = [];
  for (let i = 0; i < SPARK_N; i++) {
    HSPARKS.push({ life: 0, max: 0.3, x: 0, y: 0, vx: 0, vy: 0, col: '#ffe878' });
  }
  let _spIdx = 0;
  function spawnHudSparks(x, y, n, col) {
    for (let i = 0; i < n; i++) {
      const s = HSPARKS[_spIdx];
      _spIdx = (_spIdx + 1) % SPARK_N;
      const a = rnd() * 6.283;
      const spd = 28 + rnd() * 68;
      s.x = x; s.y = y;
      s.vx = Math.cos(a) * spd; s.vy = Math.sin(a) * spd - 12;
      s.life = s.max = 0.22 + rnd() * 0.18;
      s.col = col || '#ffe878';
    }
  }

  // ---------- Pillar 4: Stage Stats, Epigraphs, Clear Tally & Grade ----------
  const EPIGRAPHS = [
    'STONE REMEMBERS EVERY OATH BROKEN IN THE DARK.',
    'THE BELLS TOLL ONLY FOR THOSE WHO STILL DRAW BREATH.',
    'STEEL BENDS. RESOLVE DOES NOT.',
    'BELOW THE NAVE, EVEN SHADOWS CARRY TEETH.',
    'NO SANCTUARY SURVIVES WITHOUT BLOOD ON ITS STEPS.',
    'THE CROWN IS HEAVY; THE CRYPT IS DEEPER.',
    'ASHES SETTLE WHERE THE UNYIELDING WALK.',
    'HEAR THE CHAINS - THEY WERE FORGED FOR LESSER MEN.',
    'NIGHT NEVER ENDS; YOU SIMPLY OUTLIVE IT.',
    'CLAIM THE THRONE, OR BECOME ITS MONUMENT.',
  ];

  const STAGE_STATS = {
    stage: 1,
    t: 0,
    kills: 0,
    parries: 0,
    grabBreaks: 0,
    peakStyle: 0,
    secretsFound: 0,
    epigraphTxt: '',
    clearCard: null,
    clearT: 0,
  };

  function resetStageStats(stNum) {
    STAGE_STATS.stage = stNum || 1;
    STAGE_STATS.t = 0;
    STAGE_STATS.kills = 0;
    STAGE_STATS.parries = 0;
    STAGE_STATS.grabBreaks = 0;
    STAGE_STATS.peakStyle = 0;
    STAGE_STATS.secretsFound = 0;
    if (CFG.full) {
      const idx = Math.max(0, ((stNum || 1) - 1) % EPIGRAPHS.length);
      STAGE_STATS.epigraphTxt = EPIGRAPHS[idx];
    }
  }

  function computeGrade(st) {
    let score = 0;
    if (st.time < 150) score += 30; else if (st.time < 260) score += 20; else score += 10;
    score += Math.min(25, st.kills * 1.2);
    score += Math.min(25, st.peakStyle * 5);
    score += Math.min(15, (st.parries + st.grabBreaks) * 5);
    if (st.secretsTot > 0 && st.secrets >= st.secretsTot) score += 15;
    else if (st.secrets > 0) score += 8;
    if (score >= 78) return { g: 'S', col: '#ffe878' };
    if (score >= 58) return { g: 'A', col: '#ffaa40' };
    if (score >= 38) return { g: 'B', col: '#78f29c' };
    return { g: 'C', col: '#80c8ff' };
  }

  const GRADE_ORDER = { C: 1, B: 2, A: 3, S: 4 };
  function recordStageClear() {
    if (!CFG.full) return;
    const stNum = (typeof RUN !== 'undefined' && RUN.stage) ? RUN.stage : STAGE_STATS.stage;
    const secFound = (typeof LEVEL !== 'undefined' && LEVEL.secrets) ? LEVEL.secrets.filter(s => s.found).length : 0;
    const secTot = (typeof LEVEL !== 'undefined' && LEVEL.secrets) ? LEVEL.secrets.length : 0;
    const snap = {
      stage: stNum,
      time: STAGE_STATS.t,
      kills: STAGE_STATS.kills,
      secrets: secFound,
      secretsTot: secTot,
      parries: STAGE_STATS.parries,
      grabBreaks: STAGE_STATS.grabBreaks,
      peakStyle: STAGE_STATS.peakStyle,
    };
    const gr = computeGrade(snap);
    snap.grade = gr.g;
    snap.col = gr.col;
    STAGE_STATS.clearCard = snap;
    STAGE_STATS.clearT = 6.5;

    LEDGER.stages++;
    const k = 's' + stNum;
    const prev = LEDGER.grades[k];
    if (!prev || (GRADE_ORDER[gr.g] || 0) > (GRADE_ORDER[prev] || 0)) LEDGER.grades[k] = gr.g;
    saveLedger(LEDGER);
  }

  function fmtTime(sec) {
    const s = Math.max(0, sec | 0);
    const mm = (s / 60) | 0, ss = s % 60;
    return (mm < 10 ? '0' : '') + mm + ':' + (ss < 10 ? '0' : '') + ss;
  }

  // ---------- Safe Function Hooks ----------
  function cp(src, dst) { try { Object.assign(dst, src); } catch (e) {} return dst; }
  function hookAll() {
    if (typeof window.hurtPlayer === 'function') {
      const _hp = window.hurtPlayer;
      window.hurtPlayer = cp(_hp, function (dmg, srcx, srcy, opt) {
        const res = _hp.apply(this, arguments);
        if (res === 'parry') {
          addStyle(24, 'PARRY!', 'parry', '#fff2a0');
          STAGE_STATS.parries++;
          LEDGER.parries++;
          saveLedger(LEDGER);
          spawnHudSparks(240, 135, 8, '#fff2a0');
        } else if (res === 'dodged' && typeof P !== 'undefined' && P.dodgeAge < 0.22) {
          addStyle(18, 'PHANTOM DODGE!', 'dodge', '#ff7088');
        } else if (res === 'hit') {
          dropStyle(26);
        }
        return res;
      });
    }

    if (typeof window.killEnemy === 'function') {
      const _ke = window.killEnemy;
      window.killEnemy = cp(_ke, function (e, o) {
        const wasAlive = e && e.alive;
        const r = _ke.apply(this, arguments);
        if (wasAlive && e) {
          STAGE_STATS.kills++;
          LEDGER.kills++;
          const nowT = (typeof G !== 'undefined' ? G.t : 0);
          if (nowT - STYLE.lastKillT < 2.6) STYLE.multiCount++;
          else STYLE.multiCount = 1;
          STYLE.lastKillT = nowT;

          if (e.d && e.d.boss) {
            LEDGER.bosses++;
            addStyle(35, 'BOSS VANQUISHED!', 'boss', '#ffe878');
            if (typeof G !== 'undefined') G.hitstop = Math.max(G.hitstop || 0, 0.06);
          } else if (o && o.finisher) {
            addStyle(22, 'FINISHER!', 'finisher', '#ff5870');
            if (typeof G !== 'undefined') G.hitstop = Math.max(G.hitstop || 0, 0.04);
            spawnHudSparks(240, 135, 6, '#ff6880');
          } else if (STYLE.multiCount >= 3) {
            addStyle(18, STYLE.multiCount + 'X MASSACRE!', 'multi', '#ffb848');
          } else if (STYLE.multiCount === 2) {
            addStyle(15, 'DOUBLE KILL!', 'multi', '#ffaa40');
          } else if (o && o.src === 'whip') {
            addStyle(14, 'WHIP EXECUTION!', 'whip_kill', '#80ffb8');
          } else {
            addStyle(11, 'SLAIN', 'kill', '#e8d8ff');
          }
          saveLedger(LEDGER);
        }
        return r;
      });
    }

    if (typeof window.hitEnemy === 'function') {
      const _he = window.hitEnemy;
      window.hitEnemy = cp(_he, function (e, dmg, o) {
        if (CFG.grab && GRAB.tel && GRAB.tel.enemy === e && o && (o.interrupt || o.heavy || o.src === 'whip')) {
          GRAB.tel = null;
          GRAB.cd = Math.max(GRAB.cd, 6.0);
          if (e) { e.stagger = 1.6; e.state = 'stagger'; e.st = 0; e.atk = null; }
          addStyle(18, 'GRAB DENIED!', 'grab_deny', '#80ffb8');
          spawnHudSparks(240, 135, 6, '#80ffb8');
        } else if (CFG.style && o && o.src === 'whip') {
          addStyle(6, 'WHIP SNAP!', 'whip_hit', '#80ffb8');
        }
        return _he.apply(this, arguments);
      });
    }

    if (typeof window.startPick === 'function') {
      const _sp = window.startPick;
      window.startPick = cp(_sp, function (mini) {
        if (!mini) recordStageClear();
        return _sp.apply(this, arguments);
      });
      if (window.GAME && GAME.rogue && GAME.rogue.startPick) GAME.rogue.startPick = window.startPick;
    }
    if (typeof window.nextStage === 'function') {
      const _ns = window.nextStage;
      window.nextStage = cp(_ns, function () {
        const r = _ns.apply(this, arguments);
        const sn = (typeof RUN !== 'undefined' && RUN.stage) ? RUN.stage : STAGE_STATS.stage + 1;
        resetStageStats(sn);
        return r;
      });
      if (window.GAME && GAME.rogue && GAME.rogue.nextStage) GAME.rogue.nextStage = window.nextStage;
    }

    if (typeof window.updatePlayer === 'function') {
      const _up = window.updatePlayer;
      window.updatePlayer = cp(_up, function (dt) {
        if (CFG.grab && GRAB.active && typeof P !== 'undefined') {
          const ox = P.x, oy = P.y;
          const r = _up.apply(this, arguments);
          P.x = ox; P.y = oy; P.vx = 0; P.vy = 0;
          if (GRAB.enemy && GRAB.enemy.alive) {
            const ta = Math.atan2(GRAB.enemy.y - P.y, GRAB.enemy.x - P.x);
            if (typeof angDiff === 'function') P.ang += angDiff(ta, P.ang) * Math.min(1, dt * 8);
          }
          return r;
        }
        return _up.apply(this, arguments);
      });
    }

    if (typeof window.update === 'function') {
      const _upd = window.update;
      window.update = cp(_upd, function (dt) {
        const r = _upd.apply(this, arguments);
        tickS49(dt);
        return r;
      });
    }

    if (typeof window.drawHUD === 'function') {
      const _dh = window.drawHUD;
      window.drawHUD = cp(_dh, function (ctx, cam, rdt) {
        const r = _dh.apply(this, arguments);
        drawS49HUD(ctx, rdt);
        return r;
      });
    }

    if (typeof window.drawPick === 'function') {
      const _dp = window.drawPick;
      window.drawPick = cp(_dp, function (ctx) {
        const r = _dp.apply(this, arguments);
        if (CFG.full && STAGE_STATS.clearCard && typeof RUN !== 'undefined' && RUN.pickT >= 0.25) {
          const card = STAGE_STATS.clearCard;
          const bw = 70, bh = 15, bx = W - bw - 8, by = 7;
          ctx.save();
          ctx.fillStyle = 'rgba(14,6,24,0.92)';
          ctx.fillRect(bx, by, bw, bh);
          ctx.fillStyle = card.col || '#ffe878';
          ctx.fillRect(bx, by, bw, 1); ctx.fillRect(bx, by + bh - 1, bw, 1);
          ctx.fillRect(bx, by, 2, bh); ctx.fillRect(bx + bw - 2, by, 2, bh);
          if (typeof text === 'function') text(ctx, 'GRADE ' + card.grade, bx + bw / 2, by + 4, card.col || '#ffe878', 'center', 1);
          ctx.restore();
        }
        return r;
      });
    }

    // Top-layer overlay on sctx after render() so Grab Plate, Clear Ribbon & Pause Career Ledger sit cleanly above all UI
    if (typeof window.render === 'function') {
      const _ren = window.render;
      window.render = cp(_ren, function (rdt) {
        const r = _ren.apply(this, arguments);
        if (typeof sctx !== 'undefined' && typeof SCALE !== 'undefined' && typeof G !== 'undefined') {
          const needGrab = CFG.grab && G.state === 'play' && !G.paused && (GRAB.active || GRAB.tel || GRAB.shoveRing > 0);
          const needClear = CFG.full && G.state === 'play' && !G.paused && STAGE_STATS.clearCard && STAGE_STATS.clearT > 0;
          const needPause = CFG.full && G.paused && G.state === 'play' && !(window.OPT && OPT.open) && !G.pmHide;
          if (!G.paused) LEDGER_OPEN = false;
          if (needGrab || needClear || needPause) {
            sctx.save();
            sctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
            sctx.imageSmoothingEnabled = false;
            if (needGrab) drawS49GrabLayer(sctx);
            if (needClear) drawClearRibbon(sctx, STAGE_STATS.clearCard, 46);
            if (needPause) drawPauseLedger(sctx);
            sctx.restore();
          }
        }
        return r;
      });
    }
  }

  // ---------- Per-Frame Tick (Ultra-lightweight O(1)) ----------
  let _lastSecCount = 0;
  let _lastStageSeen = -1;
  function tickS49(dt) {
    if (typeof G === 'undefined' || typeof P === 'undefined') return;
    if (dt > 0.1) dt = 0.1;

    const curStage = (typeof RUN !== 'undefined' && RUN.stage) ? RUN.stage : 1;
    if (curStage !== _lastStageSeen && G.state === 'play') {
      _lastStageSeen = curStage;
      if (!(typeof RUN !== 'undefined' && RUN.hub)) resetStageStats(curStage);
      _lastSecCount = (typeof LEVEL !== 'undefined' && LEVEL.secrets) ? LEVEL.secrets.filter(s => s.found).length : 0;
    }

    if (G.state === 'play' && !G.paused && !(typeof RUN !== 'undefined' && RUN.hub)) {
      STAGE_STATS.t += dt;
      if (typeof LEVEL !== 'undefined' && LEVEL.secrets) {
        let sf = 0;
        for (let i = 0; i < LEVEL.secrets.length; i++) if (LEVEL.secrets[i].found) sf++;
        if (sf > _lastSecCount) {
          const diff = sf - _lastSecCount;
          _lastSecCount = sf;
          STAGE_STATS.secretsFound += diff;
          LEDGER.secrets += diff;
          saveLedger(LEDGER);
          addStyle(20, 'SECRET FOUND!', 'secret', '#ffe878');
        }
      }
    }

    if (STAGE_STATS.clearT > 0) STAGE_STATS.clearT = Math.max(0, STAGE_STATS.clearT - dt);

    if (CFG.style) {
      if (STYLE.pop > 0) STYLE.pop = Math.max(0, STYLE.pop - dt * 4.5);
      if (STYLE.feedT > 0) STYLE.feedT = Math.max(0, STYLE.feedT - dt);
      if (STYLE.combatHold > 0) STYLE.combatHold -= dt;
      else if (STYLE.pts > 0) {
        const decay = 4.2 + STYLE.rankIdx * 1.4;
        STYLE.pts = Math.max(0, STYLE.pts - decay * dt);
        STYLE.rankIdx = calcRankIdx(STYLE.pts);
      }
      const targetA = STYLE.rankIdx > 0 ? 1 : 0;
      STYLE.alpha += (targetA - STYLE.alpha) * Math.min(1, dt * 6);
    }

    for (let i = 0; i < SPARK_N; i++) {
      const s = HSPARKS[i];
      if (s.life > 0) {
        s.life -= dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vy += 120 * dt;
      }
    }
    if (CFG.gfx) {
      const turnShift = (P.turnV || 0) * -28 * dt;
      for (let i = 0; i < EMBER_N; i++) {
        const m = EMBERS[i];
        m.ph += dt * 2.2;
        m.x += (m.vx + Math.sin(m.ph) * 6) * dt + turnShift;
        m.y += m.vy * dt;
        if (m.y < -4) { m.y = 232; m.x = rnd() * 480; }
        if (m.x < -4) m.x += 488;
        else if (m.x > 484) m.x -= 488;
      }
    }

    if (GRAB.cd > 0) GRAB.cd = Math.max(0, GRAB.cd - dt);
    if (GRAB.mashFlash > 0) GRAB.mashFlash = Math.max(0, GRAB.mashFlash - dt * 5);
    if (GRAB.shoveRing > 0) GRAB.shoveRing = Math.max(0, GRAB.shoveRing - dt * 2.6);

    if (!CFG.grab) return;
    if (!canGrabNow()) {
      if (GRAB.active) { GRAB.active = false; GRAB.enemy = null; }
      GRAB.tel = null;
      return;
    }

    // Poll Gamepad Square / Xbox X (button 2) edge-triggered
    let sqDown = false;
    try {
      const gps = navigator.getGamepads ? navigator.getGamepads() : null;
      if (gps) {
        for (let i = 0; i < gps.length; i++) {
          const gp = gps[i];
          if (gp && gp.buttons && gp.buttons[2] && gp.buttons[2].pressed) { sqDown = true; break; }
        }
      }
    } catch (e) {}
    if (sqDown && !GRAB.padPrevSq && GRAB.active) doMash();
    GRAB.padPrevSq = sqDown;

    if (GRAB.active) {
      GRAB.t += dt;
      const e = GRAB.enemy;
      if (!e || !e.alive || e.dead) { completeGrabBreak(); return; }
      const tx = P.x + Math.cos(P.ang) * 0.92;
      const ty = P.y + Math.sin(P.ang) * 0.92;
      e.x += (tx - e.x) * Math.min(1, dt * 10);
      e.y += (ty - e.y) * Math.min(1, dt * 10);
      GRAB.prog = Math.max(4, GRAB.prog - dt * 11);
      if (GRAB.t >= GRAB.maxT) failGrab();
      return;
    }

    if (GRAB.tel) {
      const tel = GRAB.tel;
      const e = tel.enemy;
      if (!e || !e.alive || e.dead || e.stagger > 0 || e.downT > 0 || e.freezeT > 0) {
        GRAB.tel = null; return;
      }
      tel.t += dt;
      const dx = P.x - e.x, dy = P.y - e.y, dist = Math.hypot(dx, dy);
      if (tel.t >= tel.dur * 0.55 && dist > 0.85) {
        const spd = 6.2;
        if (typeof moveEntity === 'function') moveEntity(e, (dx / dist) * spd * dt, (dy / dist) * spd * dt, e.r * 0.8, 0.33, false);
      }
      if (tel.t >= tel.dur) {
        GRAB.tel = null;
        if (dist < 1.48 && P.iframes <= 0) {
          const ang = Math.atan2(e.y - P.y, e.x - P.x);
          const facing = typeof angDiff === 'function' ? Math.abs(angDiff(ang, P.ang)) < 1.3 : true;
          if (P.shieldUp && P.raise > 0.5 && P.shieldT < 0.28 && facing) {
            e.stagger = 1.9; e.state = 'stagger'; e.st = 0; e.atk = null;
            GRAB.cd = 10.0;
            addStyle(24, 'GRAB PARRIED!', 'parry', '#fff2a0');
            if (typeof SFX !== 'undefined' && SFX.play) { try { SFX.play('parry', 0.85); } catch (er) {} }
            if (typeof G !== 'undefined') { G.shake += 4; G.flashG = 0.45; }
          } else {
            triggerGrab(e);
          }
        } else {
          GRAB.cd = 6.0;
        }
      }
      return;
    }

    if (!IS_GOD && GRAB.cd <= 0 && G.enemies && G.enemies.length) {
      for (let i = 0; i < G.enemies.length; i++) {
        const e = G.enemies[i];
        if (!e.awake || !isGrabber(e)) continue;
        const dist = Math.hypot(P.x - e.x, P.y - e.y);
        if (dist > 1.35 && dist < 3.3 && Math.abs((P.z || 0) - (e.z || 0)) < 1.2) {
          if (typeof losTo === 'function' && !losTo(e.x, e.y, P.x, P.y)) continue;
          if (rnd() < dt * 1.15) {
            GRAB.tel = { enemy: e, t: 0, dur: 0.48 };
            e.flash = 1;
            if (typeof SFX !== 'undefined' && SFX.play) { try { SFX.play('screech', 0.52); } catch (er) {} }
            break;
          }
        }
      }
    }
  }

  // ---------- Ultra-Lightweight O(1) HUD & Polish Renderer ----------
  function drawS49HUD(ctx, rdt) {
    if (!ctx || typeof W === 'undefined' || typeof H === 'undefined') return;
    if (typeof G === 'undefined' || G.state !== 'play') return;
    const isHub = (typeof RUN !== 'undefined' && RUN.hub) || (typeof LEVEL !== 'undefined' && LEVEL.kind === 'hub');

    // Pillar 3: Tighter Gothic Graphics Polish
    if (CFG.gfx) {
      ctx.fillStyle = 'rgba(8,4,14,0.22)';
      ctx.fillRect(0, 0, W, 3);
      ctx.fillRect(0, 0, 3, H - 36);
      ctx.fillRect(W - 3, 0, 3, H - 36);

      const barY = H - 35;
      ctx.fillStyle = 'rgba(255,220,128,0.28)';
      ctx.fillRect(4, barY, W - 8, 1);
      ctx.fillStyle = 'rgba(10,4,16,0.45)';
      ctx.fillRect(4, barY + 1, W - 8, 1);

      if (!isHub) {
        const abyss = typeof RUN !== 'undefined' && RUN.abyss;
        for (let i = 0; i < EMBER_N; i++) {
          const m = EMBERS[i];
          const a = 0.24 + 0.20 * Math.sin(m.ph * 1.6);
          ctx.fillStyle = abyss
            ? (m.warm ? 'rgba(180,120,255,' + a.toFixed(2) + ')' : 'rgba(220,210,255,' + (a * 0.8).toFixed(2) + ')')
            : (m.warm ? 'rgba(255,176,82,' + a.toFixed(2) + ')' : 'rgba(255,232,170,' + (a * 0.7).toFixed(2) + ')');
          ctx.fillRect(m.x | 0, m.y | 0, m.sz, m.sz);
        }
      }
    }

    for (let i = 0; i < SPARK_N; i++) {
      const s = HSPARKS[i];
      if (s.life > 0) {
        ctx.globalAlpha = Math.max(0, Math.min(1, s.life / s.max));
        ctx.fillStyle = s.col;
        ctx.fillRect(s.x | 0, s.y | 0, 2, 2);
      }
    }
    ctx.globalAlpha = 1;

    const _uiBusy = (window._isFullMenu && window._isFullMenu()) || (window._stageCardUp && window._stageCardUp());
    // Pillar 2: Gothic Style Rank Badge (tucked cleanly below minimap + compass pip, suppressed on menus & stage card)
    if (CFG.style && STYLE.alpha > 0.03 && !isHub && !_uiBusy) {
      const rk = RANKS[STYLE.rankIdx] || RANKS[1];
      const bw = 74, bh = 40;
      const bx = W - bw - 6, by = 104;
      ctx.save();
      ctx.globalAlpha = Math.min(1, STYLE.alpha);
      ctx.fillStyle = 'rgba(12,4,20,0.86)';
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = rk.col;
      ctx.fillRect(bx, by, bw, 1);
      ctx.fillRect(bx, by + bh - 1, bw, 1);
      ctx.fillRect(bx, by, 1, bh);
      ctx.fillRect(bx + bw - 1, by, 1, bh);

      if (typeof text === 'function') {
        text(ctx, rk.key, bx + bw / 2, by + 3, rk.col, 'center', 2);
        text(ctx, rk.name, bx + bw / 2, by + 22, '#f0e6ff', 'center', 1);
      }
      const nextMin = RANKS[STYLE.rankIdx + 1] ? RANKS[STYLE.rankIdx + 1].min : 125;
      const prevMin = rk.min;
      const frac = Math.max(0, Math.min(1, (STYLE.pts - prevMin) / Math.max(1, nextMin - prevMin)));
      ctx.fillStyle = 'rgba(10,4,18,0.88)';
      ctx.fillRect(bx + 5, by + 32, bw - 10, 4);
      ctx.fillStyle = rk.col;
      ctx.fillRect(bx + 5, by + 32, Math.max(2, ((bw - 10) * frac) | 0), 4);

      if (STYLE.feedT > 0 && STYLE.feedTxt && typeof text === 'function') {
        ctx.globalAlpha = Math.min(1, STYLE.alpha * Math.min(1, STYLE.feedT * 1.5));
        const fw = Math.min(bw + 16, STYLE.feedTxt.length * 6 + 10);
        const fx = W - fw - 6, fy2 = by + bh + 3;
        ctx.fillStyle = 'rgba(12,4,20,0.82)';
        ctx.fillRect(fx, fy2, fw, 11);
        text(ctx, STYLE.feedTxt, fx + fw / 2, fy2 + 2, STYLE.feedCol, 'center', 1);
      }
      ctx.restore();
    }

    // Pillar 4: Stage-Entry Atmospheric Epigraph Whisper (only AFTER stage card clears, and never over captions/tips/toasts)
    const _capBusy = !!(window.TIPS && TIPS.cur) || !!(window.M9 && M9.subOn && M9.subOn()) || !!(window.M11 && M11.MK && M11.MK.banner);
    if (CFG.full && STAGE_STATS.epigraphTxt && !isHub && !GRAB.active && !_uiBusy && !_capBusy && (!G.toasts || G.toasts.length === 0)) {
      if (STAGE_STATS.t > 4.6 && STAGE_STATS.t < 8.0) {
        const u = STAGE_STATS.t - 4.6;
        const a = Math.min(1, u * 1.5, (3.4 - u) * 1.5);
        if (a > 0.05 && typeof text === 'function') {
          ctx.save();
          ctx.globalAlpha = a * 0.88;
          ctx.fillStyle = 'rgba(12,4,20,0.65)';
          ctx.fillRect(W / 2 - 150, 18, 300, 13);
          text(ctx, STAGE_STATS.epigraphTxt, W / 2, 21, '#ebd8ff', 'center', 1);
          ctx.restore();
        }
      }
    }
  }

  // ---------- Top-Layer Grab Vignette, Shockwave & Mash Escape Plate (sctx) ----------
  function drawS49GrabLayer(ctx) {
    if (GRAB.tel) {
      const k = GRAB.tel.t / GRAB.tel.dur;
      const pulse = 0.55 + 0.45 * Math.sin(k * 28);
      ctx.fillStyle = 'rgba(255,48,64,' + (0.18 * pulse).toFixed(2) + ')';
      ctx.fillRect(0, 0, W, 6);
      ctx.fillRect(0, H - 41, W, 5);
      if (typeof text === 'function') {
        text(ctx, '! LUNGE INCOMING !', W / 2, 52, pulse > 0.7 ? '#ffe880' : '#ff4858', 'center', 1);
      }
    }

    if (GRAB.shoveRing > 0) {
      const p = 1 - GRAB.shoveRing;
      const rad = 18 + p * 160;
      ctx.save();
      ctx.globalAlpha = GRAB.shoveRing * 0.85;
      ctx.strokeStyle = '#ffe678';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(W / 2, H / 2 - 12, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#ff4058';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(W / 2, H / 2 - 12, rad * 0.78, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (GRAB.active) {
      const t = GRAB.t;
      const urg = Math.min(1, t / GRAB.maxT);
      const pulse = 0.5 + 0.5 * Math.sin(t * 22);

      const edgeA = (0.28 + 0.22 * urg + 0.1 * pulse).toFixed(2);
      ctx.fillStyle = 'rgba(170,8,26,' + edgeA + ')';
      ctx.fillRect(0, 0, 14, H - 35);
      ctx.fillRect(W - 14, 0, 14, H - 35);
      ctx.fillRect(0, 0, W, 10);

      ctx.fillStyle = 'rgba(255,60,78,' + (0.45 + 0.35 * pulse).toFixed(2) + ')';
      for (let c = 0; c < 3; c++) {
        const cy = 44 + c * 52 + ((Math.sin(t * 16 + c) * 3) | 0);
        ctx.fillRect(4, cy, 18 - c * 2, 3);
        ctx.fillRect(W - 22 + c * 2, cy + 8, 18 - c * 2, 3);
      }

      // Centered Escape Plate at y = 114 (clear of bottom HUD bar AND tutorials)
      const pw = 240, ph = 48;
      const px = ((W - pw) / 2) | 0, py = 114;
      ctx.fillStyle = 'rgba(14,4,18,0.92)';
      ctx.fillRect(px, py, pw, ph);
      ctx.fillStyle = GRAB.mashFlash > 0.2 ? '#ffe878' : '#e03048';
      ctx.fillRect(px, py, pw, 2);
      ctx.fillRect(px, py + ph - 2, pw, 2);
      ctx.fillRect(px, py, 2, ph);
      ctx.fillRect(px + pw - 2, py, 2, ph);
      ctx.fillStyle = '#ffe878';
      ctx.fillRect(px + 2, py + 2, 3, 3);
      ctx.fillRect(px + pw - 5, py + 2, 3, 3);

      if (typeof text === 'function') {
        text(ctx, 'GRABBED BY ' + GRAB.lastEnemyName + '!', W / 2, py + 5, pulse > 0.5 ? '#ff6078' : '#ffd870', 'center', 1);
        const prompt = (G.inputMode === 'pad') ? 'MASH [SQUARE] TO BREAK FREE!' : 'MASH [SQUARE] / E / SPACE';
        text(ctx, prompt, W / 2, py + 16, '#ffffff', 'center', 1);
      }

      const bx = px + 10, by = py + 28, bw = pw - 20, bh = 9;
      ctx.fillStyle = '#1e0814';
      ctx.fillRect(bx, by, bw, bh);
      const fillW = Math.max(2, ((bw * (GRAB.prog / 100)) | 0));
      ctx.fillStyle = GRAB.prog > 70 ? '#ffe668' : (GRAB.prog > 40 ? '#ff9838' : '#e02848');
      ctx.fillRect(bx, by, fillW, bh);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(bx, by, fillW, 2);

      const rem = Math.max(0, 1 - urg);
      ctx.fillStyle = '#380a18';
      ctx.fillRect(bx, by + bh + 3, bw, 3);
      ctx.fillStyle = rem < 0.3 ? '#ff3040' : '#c890ff';
      ctx.fillRect(bx, by + bh + 3, (bw * rem) | 0, 3);
    }
  }

  function drawClearRibbon(ctx, card, y) {
    if (!ctx || !card) return;
    const rw = 388, rh = 24;
    const rx = ((W - rw) / 2) | 0;
    ctx.save();
    ctx.fillStyle = 'rgba(14,6,24,0.92)';
    ctx.fillRect(rx, y, rw, rh);
    ctx.fillStyle = card.col || '#ffe878';
    ctx.fillRect(rx, y, rw, 1);
    ctx.fillRect(rx, y + rh - 1, rw, 1);
    ctx.fillRect(rx, y, 2, rh);
    ctx.fillRect(rx + rw - 2, y, 2, rh);
    if (typeof text === 'function') {
      const pk = (RANKS[card.peakStyle] && RANKS[card.peakStyle].key) || '-';
      text(ctx, 'GRADE ' + card.grade, rx + 10, y + 8, card.col || '#ffe878', 'left', 1);
      const line = 'TIME ' + fmtTime(card.time) + '  KILLS ' + card.kills + '  SEC ' + card.secrets + '/' + card.secretsTot + '  RANK ' + pk;
      text(ctx, line, rx + 78, y + 8, '#f0e6ff', 'left', 1);
    }
    ctx.restore();
  }

  function drawPauseLedger(ctx) {
    if (!ctx || typeof text !== 'function') return;
    if (LEDGER_OPEN) {
      ctx.fillStyle = 'rgba(8,2,14,0.95)';
      ctx.fillRect(0, 0, W, H);
    }
    const lbl = LEDGER_OPEN ? '[L] CLOSE' : '[L] LEDGER';
    const hw = 94, hx = W - hw - 8, hy = H - 19;
    ctx.fillStyle = 'rgba(18,7,30,0.92)';
    ctx.fillRect(hx, hy, hw, 14);
    ctx.fillStyle = '#9c74c8';
    ctx.fillRect(hx, hy, hw, 1);
    ctx.fillRect(hx, hy + 13, hw, 1);
    ctx.fillRect(hx, hy, 1, 14);
    ctx.fillRect(hx + hw - 1, hy, 1, 14);
    text(ctx, lbl, hx + (hw >> 1), hy + 4, '#ffe898', 'center', 1);

    if (!LEDGER_OPEN) return;
    const pw = 300, ph = 188;
    const px = ((W - pw) / 2) | 0, py = 40;
    ctx.fillStyle = 'rgba(12,4,22,0.98)';
    ctx.fillRect(px, py, pw, ph);
    if (typeof goldFrame === 'function') goldFrame(ctx, px, py, pw, ph, '#ffe080');
    text(ctx, 'CAREER LEDGER', W / 2, py + 10, '#ffe080', 'center', 2);

    const pk = (RANKS[LEDGER.peakStyle] && RANKS[LEDGER.peakStyle].key) || '--';
    const rows = [
      ['STAGES CLEARED', String(LEDGER.stages)],
      ['BOSSES VANQUISHED', String(LEDGER.bosses)],
      ['FOES SLAIN', String(LEDGER.kills)],
      ['PARRIES LANDED', String(LEDGER.parries)],
      ['GRAB BREAKS', String(LEDGER.grabBreaks)],
      ['SECRETS UNCOVERED', String(LEDGER.secrets)],
      ['PEAK STYLE RANK', pk],
    ];
    let yy = py + 36;
    for (let i = 0; i < rows.length; i++) {
      text(ctx, rows[i][0], px + 18, yy, '#c8b8e0', 'left', 1);
      text(ctx, rows[i][1], px + pw - 18, yy, '#ffe890', 'right', 1);
      yy += 13;
    }
    text(ctx, 'BEST STAGE GRADES', W / 2, yy + 6, '#e0b8ff', 'center', 1);
    yy += 19;
    const gx0 = px + 18;
    for (let s = 1; s <= 10; s++) {
      const gx = gx0 + (s - 1) * 26;
      const g = LEDGER.grades['s' + s] || '-';
      const gc = g === 'S' ? '#ffe878' : g === 'A' ? '#ffaa40' : g === 'B' ? '#78f29c' : g === 'C' ? '#80c8ff' : '#685878';
      ctx.fillStyle = 'rgba(28,12,44,0.92)';
      ctx.fillRect(gx, yy, 22, 22);
      ctx.fillStyle = gc;
      ctx.fillRect(gx, yy, 22, 1);
      ctx.fillRect(gx, yy + 21, 22, 1);
      text(ctx, String(s), gx + 11, yy + 3, '#a898c0', 'center', 1);
      text(ctx, g, gx + 11, yy + 12, gc, 'center', 1);
    }
    text(ctx, 'PRESS [L] OR [ESC] TO RETURN', W / 2, py + ph - 14, '#a898c8', 'center', 1);
  }

  // ---------- Debug / Screenshot Showcase Helpers ----------
  M.testGrab = function () {
    if (typeof G === 'undefined' || typeof P === 'undefined') return false;
    let target = null;
    if (G.enemies) {
      for (let i = 0; i < G.enemies.length; i++) {
        const e = G.enemies[i];
        if (e && e.alive && !(e.d && e.d.boss)) { target = e; break; }
      }
    }
    if (target) {
      target.awake = true;
      target.x = P.x + Math.cos(P.ang) * 0.95;
      target.y = P.y + Math.sin(P.ang) * 0.95;
    }
    triggerGrab(target || { alive: true, x: P.x + Math.cos(P.ang), y: P.y + Math.sin(P.ang), d: { name: 'Rotting Zombie', dmg: 12 } });
    GRAB.prog = 52;
    return true;
  };
  M.testBreak = function () {
    if (!GRAB.active) M.testGrab();
    GRAB.prog = 95;
    doMash();
    return true;
  };
  M.testStyle = function (pts, label) {
    STYLE.pts = pts || 88;
    STYLE.rankIdx = calcRankIdx(STYLE.pts);
    STYLE.alpha = 1;
    STYLE.combatHold = 5;
    STYLE.feedTxt = label || 'GRAB BREAK!';
    STYLE.feedCol = '#ffe878';
    STYLE.feedT = 4;
    return RANKS[STYLE.rankIdx].key;
  };
  M.testClear = function () {
    STAGE_STATS.t = 118;
    STAGE_STATS.kills = 24;
    STAGE_STATS.parries = 4;
    STAGE_STATS.grabBreaks = 2;
    STAGE_STATS.peakStyle = 5;
    recordStageClear();
    return STAGE_STATS.clearCard;
  };
  M.testLedger = function (open) {
    if (typeof G !== 'undefined') G.paused = (open !== false);
    LEDGER_OPEN = (open !== false);
    return LEDGER_OPEN;
  };

  hookAll();
})();
