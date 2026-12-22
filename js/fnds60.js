// ===== fndS60a: Feng Shui Prop Placement Cleanup =====
// Deterministically cleans floor-standing decorative props across all stages:
// 1. Stairs / steps & immediate stair landings/approaches (?fndS60stairs=0):
//    Detects stairs/steps from FH neighbor height deltas (excluding 1x1 statue plinths)
//    and nudges decorative props off stairs/steps and immediate stair approaches onto
//    nearby valid flat wall-hugging tiles (or drops if no clean spot exists).
// 2. Doorways, narrow bottlenecks, mid-walkway & overlaps (?fndS60doors=0):
//    Nudges decorative props out of 1-wide/2-wide doorways, doorway thresholds,
//    2-wide corridor bottlenecks, gameplay anchor clearances (shrines/NPCs/pickups/
//    start/exit/checkpoints/signs), and prop-to-prop overlaps.
// Scope: decorative floor-standing props only:
//   - LEVEL.m34.props: coffin, garg, cand (leaves ceiling-hanging chain/cage untouched)
//   - M61.dressList(): bonescatter, p_grave, m34_coffin, p_m14candles, candelabra
//   - LEVEL.props: bones, grave, pew, angel (leaves pedestal angels untouched)
// Never touches gameplay objects, pickups, shrines, NPCs, triggers, colliders, or Math.random().
// Master kill switch: ?fndS60=0.
(function () {
  const Q = location.search || '';
  const z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndS60');
  const stairsOn = !off && !z('fndS60stairs');
  const doorsOn = !off && !z('fndS60doors');

  const stats = {
    runs: 0,
    checked: 0,
    movedStair: 0,
    droppedStair: 0,
    movedDoor: 0,
    droppedDoor: 0,
    movedOverlap: 0,
    droppedOverlap: 0
  };

  const M = window.FNDS60 = {
    v: 'fndS60a',
    on: !off,
    stairsOn,
    doorsOn,
    stats,
    cleanNow: null
  };

  if (off || (!stairsOn && !doorsOn)) {
    M.cleanNow = () => false;
    return;
  }

  const M34_FLOOR = { coffin: 0.5, garg: 0.62, cand: 0.44 };
  const M61_FLOOR = {
    bonescatter: 0.6,
    p_grave: 0.42,
    m34_coffin: 0.42,
    p_m14candles: 0.44,
    candelabra: 0.44
  };
  const LP_DECOR = { bones: 0.6, grave: 0.48, pew: 0.7, angel: 0.62 };
  const WALL_HUG = { coffin: 1, garg: 1, cand: 1, m34_coffin: 1, p_m14candles: 1, candelabra: 1 };
  const BULKY = { coffin: 1, garg: 1, cand: 1, m34_coffin: 1, candelabra: 1, pew: 1, grave: 1, p_grave: 1, angel: 1 };

  let lastGeoSolid = null;
  let lastGeoMW = 0;
  let lastGeoMH = 0;
  let geoCache = null;

  function buildGeo() {
    if (typeof SOLID === 'undefined' || typeof FH === 'undefined' || typeof MW === 'undefined' || typeof MH === 'undefined') return null;
    if (geoCache && lastGeoSolid === SOLID && lastGeoMW === MW && lastGeoMH === MH) return geoCache;

    const w = MW | 0, h = MH | 0, N = w * h;
    const open = (x, y) => x >= 0 && y >= 0 && x < w && y < h && !SOLID[y * w + x];

    const plinth = new Uint8Array(N);
    const step = new Uint8Array(N);
    const stair = new Uint8Array(N);
    const stairApproach = new Uint8Array(N);
    const door = new Uint8Array(N);
    const thresh = new Uint8Array(N);
    const narrow = new Uint8Array(N);

    // 1. Identify 1x1 statue plinths (raised tile where all open 4-neighbors are >0.15 lower)
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        if (SOLID[i]) continue;
        const fh = FH[i];
        if (fh < 0.25) continue;
        let nOpen = 0, nLower = 0;
        if (open(x + 1, y)) { nOpen++; if (FH[i + 1] < fh - 0.15) nLower++; }
        if (open(x - 1, y)) { nOpen++; if (FH[i - 1] < fh - 0.15) nLower++; }
        if (open(x, y + 1)) { nOpen++; if (FH[i + w] < fh - 0.15) nLower++; }
        if (open(x, y - 1)) { nOpen++; if (FH[i - w] < fh - 0.15) nLower++; }
        if (nOpen >= 3 && nOpen === nLower) plinth[i] = 1;
      }
    }

    // 2. Identify steps and stair treads from FH neighbor deltas
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        if (SOLID[i] || plinth[i]) continue;
        const fh = FH[i];
        let hasUp = false, hasDown = false, maxDiff = 0;
        const nbs = [i + 1, i - 1, i + w, i - w];
        for (let k = 0; k < 4; k++) {
          const j = nbs[k];
          if (SOLID[j] || plinth[j]) continue;
          const d = FH[j] - fh;
          const ad = d < 0 ? -d : d;
          if (ad > 0.08) {
            if (d > 0.08) hasUp = true;
            if (d < -0.08) hasDown = true;
            if (ad > maxDiff) maxDiff = ad;
          }
        }
        if (maxDiff > 0.08) step[i] = 1;
        if ((hasUp && hasDown) || (fh > 0.12 && maxDiff > 0.08)) stair[i] = 1;
      }
    }

    // 3. Mark immediate stair approaches / landings (Manhattan <= 2 from stair tread + 3 tiles along stair axis)
    const dirs4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        if (!stair[i]) continue;
        for (let dy = -2; dy <= 2; dy++) {
          const ny = y + dy;
          if (ny < 1 || ny >= h - 1) continue;
          const rem = 2 - (dy < 0 ? -dy : dy);
          for (let dx = -rem; dx <= rem; dx++) {
            const nx = x + dx;
            if (nx < 1 || nx >= w - 1) continue;
            const j = ny * w + nx;
            if (!SOLID[j] && !plinth[j]) stairApproach[j] = 1;
          }
        }
        // Extend 3 tiles straight along the stair step axis (clear direct sightline & approach)
        const fh = FH[i];
        for (let d = 0; d < 4; d++) {
          const ddx = dirs4[d][0], ddy = dirs4[d][1];
          const nx1 = x + ddx, ny1 = y + ddy;
          if (!open(nx1, ny1) || plinth[ny1 * w + nx1]) continue;
          if (Math.abs(FH[ny1 * w + nx1] - fh) > 0.08) {
            for (let s = 1; s <= 3; s++) {
              const ax = x + ddx * s, ay = y + ddy * s;
              if (!open(ax, ay)) break;
              if (!plinth[ay * w + ax]) stairApproach[ay * w + ax] = 1;
            }
          }
        }
      }
    }

    // 4. Identify 1-wide & 2-wide doorways, doorway thresholds, and 2-wide bottlenecks
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        if (SOLID[i]) continue;
        const wN = !open(x, y - 1), wS = !open(x, y + 1);
        const wW = !open(x - 1, y), wE = !open(x + 1, y);

        // 1-wide doorway or 1-wide corridor
        if ((wW && wE && !wN && !wS) || (wN && wS && !wW && !wE)) {
          door[i] = 1;
          if (wW && wE) {
            if (open(x, y - 1)) thresh[(y - 1) * w + x] = 1;
            if (open(x, y + 1)) thresh[(y + 1) * w + x] = 1;
          } else {
            if (open(x - 1, y)) thresh[y * w + (x - 1)] = 1;
            if (open(x + 1, y)) thresh[y * w + (x + 1)] = 1;
          }
          continue;
        }

        // 2-wide corridor / doorway check
        if (wW && !wE && !open(x + 2, y) && !wN && !wS && open(x + 1, y - 1) && open(x + 1, y + 1)) {
          if (open(x - 1, y - 1) || open(x - 1, y + 1) || open(x + 2, y - 1) || open(x + 2, y + 1)) door[i] = 1;
          else narrow[i] = 1;
        } else if (wE && !wW && !open(x - 2, y) && !wN && !wS && open(x - 1, y - 1) && open(x - 1, y + 1)) {
          if (open(x + 1, y - 1) || open(x + 1, y + 1) || open(x - 2, y - 1) || open(x - 2, y + 1)) door[i] = 1;
          else narrow[i] = 1;
        } else if (wN && !wS && !open(x, y + 2) && !wW && !wE && open(x - 1, y + 1) && open(x + 1, y + 1)) {
          if (open(x - 1, y - 1) || open(x + 1, y - 1) || open(x - 1, y + 2) || open(x + 1, y + 2)) door[i] = 1;
          else narrow[i] = 1;
        } else if (wS && !wN && !open(x, y - 2) && !wW && !wE && open(x - 1, y - 1) && open(x + 1, y - 1)) {
          if (open(x - 1, y + 1) || open(x + 1, y + 1) || open(x - 1, y - 2) || open(x + 1, y - 2)) door[i] = 1;
          else narrow[i] = 1;
        }
      }
    }

    lastGeoSolid = SOLID;
    lastGeoMW = w;
    lastGeoMH = h;
    geoCache = { w, h, plinth, step, stair, stairApproach, door, thresh, narrow };
    return geoCache;
  }

  function collectAnchors() {
    const anchors = [];
    if (typeof LEVEL === 'undefined' || !LEVEL) return anchors;
    const addPt = (x, y, r) => {
      if (typeof x === 'number' && typeof y === 'number') anchors.push([x, y, r]);
    };
    if (LEVEL.start) addPt(LEVEL.start.x, LEVEL.start.y, 1.8);
    if (LEVEL.exit) addPt(LEVEL.exit.x, LEVEL.exit.y, 1.5);
    const lists = [
      [LEVEL.shrines, 1.35],
      [LEVEL.npcs, 1.35],
      [LEVEL.pickups, 1.15],
      [LEVEL.checkpoints, 1.25],
      [LEVEL.signs, 1.15],
      [LEVEL.portals, 1.35],
      [LEVEL.cracks, 1.2],
      [LEVEL.hooks, 1.1]
    ];
    for (let li = 0; li < lists.length; li++) {
      const arr = lists[li][0], rad = lists[li][1];
      if (!Array.isArray(arr)) continue;
      for (let i = 0; i < arr.length; i++) {
        const a = arr[i];
        if (!a) continue;
        if (typeof a.x === 'number' && typeof a.y === 'number') addPt(a.x, a.y, rad);
      }
    }
    // Also keep decorative props clear of non-decorative LEVEL.props (torches, braziers, bells, lecterns, altars, etc.)
    if (Array.isArray(LEVEL.props)) {
      for (let i = 0; i < LEVEL.props.length; i++) {
        const pr = LEVEL.props[i];
        if (!pr || LP_DECOR[pr.type]) continue;
        if (typeof pr.x === 'number' && typeof pr.y === 'number') addPt(pr.x, pr.y, 0.85);
      }
    }
    return anchors;
  }

  function inBox(box, x, y, pad) {
    if (!box) return false;
    return x >= box.x0 - pad && x <= box.x1 + pad && y >= box.y0 - pad && y <= box.y1 + pad;
  }

  function wallInfo(geo, tx, ty) {
    const w = geo.w, h = geo.h;
    const isWall = (x, y) => x < 0 || y < 0 || x >= w || y >= h || !!SOLID[y * w + x];
    const wN = isWall(tx, ty - 1) ? 1 : 0;
    const wS = isWall(tx, ty + 1) ? 1 : 0;
    const wW = isWall(tx - 1, ty) ? 1 : 0;
    const wE = isWall(tx + 1, ty) ? 1 : 0;
    return { wN, wS, wW, wE, nW: wN + wS + wW + wE };
  }

  function safeFloorAt(x, y) {
    if (typeof floorAt === 'function') {
      try { return floorAt(x, y); } catch (e) { }
    }
    const tx = Math.floor(x), ty = Math.floor(y);
    if (tx >= 0 && ty >= 0 && tx < MW && ty < MH) return FH[ty * MW + tx] || 0;
    return 0;
  }

  function hitsAnchor(anchors, x, y) {
    for (let i = 0; i < anchors.length; i++) {
      const a = anchors[i];
      const dx = x - a[0], dy = y - a[1];
      if (dx * dx + dy * dy < a[2] * a[2]) return true;
    }
    return false;
  }

  function hitsPlaced(placed, x, y, isBulky) {
    for (let i = 0; i < placed.length; i++) {
      const p = placed[i];
      const dx = x - p.x, dy = y - p.y;
      const minD = (isBulky && p.bulky) ? 1.15 : 0.8;
      if (dx * dx + dy * dy < minD * minD) return true;
    }
    return false;
  }

  function classifyViolation(geo, anchors, placed, x, y, kind) {
    const tx = Math.floor(x), ty = Math.floor(y);
    if (tx < 1 || ty < 1 || tx >= geo.w - 1 || ty >= geo.h - 1) return 'door';
    const i = ty * geo.w + tx;
    if (SOLID[i]) return 'door';

    // Never move intentional pedestal angels off their 1x1 plinths
    if (kind === 'angel' && geo.plinth[i]) return null;

    if (stairsOn) {
      if (geo.step[i] || geo.stair[i] || geo.stairApproach[i]) return 'stair';
    }

    if (doorsOn) {
      if (geo.door[i] || geo.thresh[i]) return 'door';
      if (BULKY[kind] && geo.narrow[i]) return 'door';
      if (hitsAnchor(anchors, x, y)) return 'door';
      if (hitsPlaced(placed, x, y, !!BULKY[kind])) return 'overlap';
    }

    return null;
  }

  function findNudge(geo, anchors, placed, origX, origY, kind, pw, wasInArena) {
    const w = geo.w, h = geo.h;
    const ox = Math.floor(origX), oy = Math.floor(origY);
    const needWall = !!WALL_HUG[kind];
    const isBulky = !!BULKY[kind];
    const origI = (oy >= 0 && oy < h && ox >= 0 && ox < w) ? oy * w + ox : -1;
    const origFh = origI >= 0 ? FH[origI] : 0;
    const origOnStep = origI >= 0 ? !!(geo.step[origI] || geo.stair[origI]) : false;
    const arena = (typeof LEVEL !== 'undefined' && LEVEL) ? LEVEL.arena : null;
    const off = Math.max(0.08, 0.5 - pw / 2 - 0.06);

    let best = null;
    let bestScore = 1e9;

    for (let rad = 1; rad <= 4; rad++) {
      for (let dy = -rad; dy <= rad; dy++) {
        const ty = oy + dy;
        if (ty < 1 || ty >= h - 1) continue;
        for (let dx = -rad; dx <= rad; dx++) {
          if (Math.max(dx < 0 ? -dx : dx, dy < 0 ? -dy : dy) !== rad) continue;
          const tx = ox + dx;
          if (tx < 1 || tx >= w - 1) continue;
          const i = ty * w + tx;
          if (SOLID[i] || geo.plinth[i]) continue;
          if (typeof FT !== 'undefined' && FT && FT[i] === 6) continue;
          if (Math.abs(FH[i]) > 1.5) continue;
          if (!origOnStep && Math.abs(FH[i] - origFh) > 0.18) continue;
          if (arena && !wasInArena && inBox(arena, tx, ty, 1)) continue;

          if (stairsOn && (geo.step[i] || geo.stair[i] || geo.stairApproach[i])) continue;
          if (doorsOn && (geo.door[i] || geo.thresh[i] || (isBulky && geo.narrow[i]))) continue;

          const wi = wallInfo(geo, tx, ty);
          if (needWall) {
            if (!wi.nW || wi.nW > 2 || (wi.wN && wi.wS) || (wi.wW && wi.wE)) continue;
            if (kind === 'garg' && wi.nW !== 2) continue;
          }

          let nx = tx + 0.5;
          let ny = ty + 0.5;
          if (needWall && wi.nW > 0) {
            nx += wi.wE ? off : wi.wW ? -off : 0;
            ny += wi.wS ? off : wi.wN ? -off : 0;
          }

          if (doorsOn) {
            if (hitsAnchor(anchors, nx, ny)) continue;
            if (hitsPlaced(placed, nx, ny, isBulky)) continue;
          }

          const dist2 = (nx - origX) * (nx - origX) + (ny - origY) * (ny - origY);
          // Slight preference for wall-hugging alcoves
          const wallBonus = wi.nW === 2 ? -0.15 : wi.nW === 1 ? -0.05 : 0;
          const score = dist2 + wallBonus + ty * 1e-5 + tx * 1e-7;
          if (score < bestScore) {
            bestScore = score;
            best = { x: nx, y: ny, z: safeFloorAt(nx, ny) };
          }
        }
      }
      if (best) break;
    }
    return best;
  }

  function cleanArray(arr, getKind, getPw, geo, anchors, placed, arena) {
    if (!Array.isArray(arr) || !arr.length) return;
    for (let i = 0; i < arr.length; i++) {
      const p = arr[i];
      if (!p || typeof p.x !== 'number' || typeof p.y !== 'number') continue;
      const kind = getKind(p);
      if (!kind) continue;
      stats.checked++;

      const reason = classifyViolation(geo, anchors, placed, p.x, p.y, kind);
      if (!reason) {
        placed.push({ x: p.x, y: p.y, bulky: !!BULKY[kind] });
        continue;
      }

      const wasInArena = arena ? inBox(arena, Math.floor(p.x), Math.floor(p.y), 0) : false;
      const spot = findNudge(geo, anchors, placed, p.x, p.y, kind, getPw(kind), wasInArena);
      if (spot) {
        p.x = spot.x;
        p.y = spot.y;
        p.z = spot.z;
        placed.push({ x: spot.x, y: spot.y, bulky: !!BULKY[kind] });
        if (reason === 'stair') stats.movedStair++;
        else if (reason === 'overlap') stats.movedOverlap++;
        else stats.movedDoor++;
      } else {
        arr.splice(i, 1);
        i--;
        if (reason === 'stair') stats.droppedStair++;
        else if (reason === 'overlap') stats.droppedOverlap++;
        else stats.droppedDoor++;
      }
    }
  }

  function cleanIfNeeded(m34Data) {
    try {
      if (typeof LEVEL === 'undefined' || !LEVEL || typeof SOLID === 'undefined' || !SOLID) return false;
      if (LEVEL.kind === 'hub' || (typeof RUN !== 'undefined' && RUN && RUN.hub)) return false;

      const D = m34Data || LEVEL.m34 || null;
      let DL = null;
      try {
        if (window.M61 && typeof M61.dressList === 'function') DL = M61.dressList();
      } catch (e) { }
      const LP = Array.isArray(LEVEL.props) ? LEVEL.props : null;

      const needD = !!(D && Array.isArray(D.props) && D._s60 !== SOLID);
      const needDL = !!(Array.isArray(DL) && DL.length && DL._s60 !== SOLID);
      const needLP = !!(LP && LP.length && LP._s60 !== SOLID);

      if (!needD && !needDL && !needLP) return false;

      const geo = buildGeo();
      if (!geo) return false;

      const anchors = collectAnchors();
      const placed = [];
      const arena = LEVEL.arena || null;

      // Seed placed list with any already-cleaned arrays so later lazy arrays avoid overlaps
      if (!needLP && LP) {
        for (let i = 0; i < LP.length; i++) {
          const p = LP[i];
          if (p && LP_DECOR[p.type]) placed.push({ x: p.x, y: p.y, bulky: !!BULKY[p.type] });
        }
      }
      if (!needD && D && Array.isArray(D.props)) {
        for (let i = 0; i < D.props.length; i++) {
          const p = D.props[i];
          if (p && M34_FLOOR[p.t]) placed.push({ x: p.x, y: p.y, bulky: !!BULKY[p.t] });
        }
      }
      if (!needDL && Array.isArray(DL)) {
        for (let i = 0; i < DL.length; i++) {
          const d = DL[i];
          if (d && M61_FLOOR[d.tex]) placed.push({ x: d.x, y: d.y, bulky: !!BULKY[d.tex] });
        }
      }

      // Clean decorative LEVEL.props first (established architectural/room props)
      if (needLP) {
        cleanArray(LP, p => LP_DECOR[p.type] ? p.type : null, k => LP_DECOR[k] || 0.5, geo, anchors, placed, arena);
        LP._s60 = SOLID;
      }

      // Clean M34 floor-standing props (coffin, garg, cand; leave chain/cage untouched)
      if (needD) {
        cleanArray(D.props, p => M34_FLOOR[p.t] ? p.t : null, k => M34_FLOOR[k] || 0.5, geo, anchors, placed, arena);
        D._s60 = SOLID;
      }

      // Clean M61 ossuary dressList props
      if (needDL) {
        cleanArray(DL, d => M61_FLOOR[d.tex] ? d.tex : null, k => M61_FLOOR[k] || 0.45, geo, anchors, placed, arena);
        DL._s60 = SOLID;
      }

      stats.runs++;
      return true;
    } catch (e) {
      return false;
    }
  }

  M.cleanNow = () => cleanIfNeeded();

  // Hook M34.cur with O(1) guard so lazy decoration is cleaned immediately before first draw
  function hookM34() {
    if (!window.M34 || typeof M34.cur !== 'function' || M34.cur._s60) return false;
    const _cur = M34.cur;
    const wrapped = function () {
      const D = _cur.apply(this, arguments);
      if (D && (D._s60 !== SOLID || (LEVEL && LEVEL.props && LEVEL.props._s60 !== SOLID))) {
        cleanIfNeeded(D);
      }
      return D;
    };
    wrapped._s60 = 1;
    M34.cur = wrapped;
    return true;
  }

  // Hook M9 stage & side-floor events (never wraps buildStage / nextStage / etc.)
  function hookM9() {
    if (!window.M9 || typeof M9.on !== 'function') return false;
    M9.on('stage', () => {
      try {
        if (window.M34 && typeof M34.cur === 'function') M34.cur();
        cleanIfNeeded();
      } catch (e) { }
    });
    M9.on('floor', () => {
      try {
        if (window.M34 && typeof M34.cur === 'function') M34.cur();
        cleanIfNeeded();
      } catch (e) { }
    });
    return true;
  }

  hookM34();
  hookM9();
  cleanIfNeeded();

  // Brief bounded poll in case M34/M9 initialize slightly after script load
  if (!window.M34 || !M34.cur || !M34.cur._s60) {
    let tries = 0;
    const iv = setInterval(() => {
      if (hookM34() || ++tries > 50) clearInterval(iv);
    }, 100);
  }
})();
