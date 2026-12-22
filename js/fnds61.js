'use strict';
// ===== fndS61a: Pre-Stage Story Boss Intros + Consistent 8px Typography =====
// 1. Consistent 8px typography (?fndS61type=0):
//    Redraws scene/chapter-card story lines in the pure 8px font on every line of every stage,
//    wrapping cleanly at word boundaries (<= 54 chars) so text never switches to the condensed
//    6px font and never flips mid-typewriter reveal. Preserves 100% of story words.
// 2. Rich gothic boss intro presentation (?fndS61art=0):
//    Replaces the flat brightness(0.12) silhouette + haze disc in M10.storyArt.m10_chapter
//    with stage-matched gothic architecture, volumetric light shafts, chiaroscuro rim-lit
//    boss reveals (offscreen-cached), rolling pedestal mist, and deterministic particles.
// Master kill switch: ?fndS61=0.
(function () {
  const Q = location.search || '';
  const z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndS61');
  const artOn = !off && !z('fndS61art');
  const typeOn = !off && !z('fndS61type');
  const M = window.FNDS61 = {
    v: 'fndS61a', on: !off, artOn, typeOn,
    stats: { artDraws: 0, typeDraws: 0, cacheBuilt: 0 }
  };
  if (off) return;

  const TAU = Math.PI * 2;
  const MAX_CH = 54; // 54 * 8px = 432px inside W = 480 (24px margins each side)
  const rgba = (r, g, b, a) => 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';

  // ---------- 1. Punctuation-aware balanced word-wrap (pure 8px, 100% word preservation) ----------
  const wrapCache = new Map();
  function wrapOne(str, maxCh) {
    if (str.length <= maxCh) return [str];
    const words = str.split(' ');
    const greedy = [];
    let cur = '';
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      if (!cur) cur = w;
      else if ((cur.length + 1 + w.length) <= maxCh) cur += ' ' + w;
      else { greedy.push(cur); cur = w; }
    }
    if (cur) greedy.push(cur);
    if (greedy.length === 2) {
      let best = -1, bestScore = 1e9;
      for (let i = 1; i < words.length; i++) {
        const a = words.slice(0, i).join(' '), b = words.slice(i).join(' ');
        if (a.length <= maxCh && b.length <= maxCh) {
          const pBonus = /[.!?:]$/.test(a) ? -18 : /[,;]$/.test(a) ? -8 : 0;
          const score = Math.abs(a.length - b.length) + pBonus;
          if (score < bestScore) { bestScore = score; best = i; }
        }
      }
      if (best > 0) return [words.slice(0, best).join(' '), words.slice(best).join(' ')];
    }
    return greedy;
  }

  function wrapStory(rawLines) {
    const key = rawLines.join('\u0001');
    const hit = wrapCache.get(key);
    if (hit) return hit;
    let out;
    if (rawLines.every(l => l.length <= MAX_CH)) {
      out = rawLines.slice();
    } else {
      const perLine = [];
      for (let i = 0; i < rawLines.length; i++) {
        const parts = wrapOne(rawLines[i], MAX_CH);
        for (let j = 0; j < parts.length; j++) perLine.push(parts[j]);
      }
      if (perLine.length <= 3) {
        out = perLine;
      } else {
        const words = rawLines.join(' ').split(' ');
        let best = null, bestScore = 1e9;
        for (let i = 1; i < words.length - 1; i++) {
          const a = words.slice(0, i).join(' ');
          if (a.length > MAX_CH) break;
          for (let j = i + 1; j < words.length; j++) {
            const b = words.slice(i, j).join(' ');
            if (b.length > MAX_CH) break;
            const c = words.slice(j).join(' ');
            if (c.length > MAX_CH) continue;
            const spread = Math.max(a.length, b.length, c.length) - Math.min(a.length, b.length, c.length);
            const pBonus = (/[.!?:]$/.test(a) ? -14 : 0) + (/[.!?:]$/.test(b) ? -14 : 0);
            const score = spread + pBonus;
            if (score < bestScore) { bestScore = score; best = [a, b, c]; }
          }
        }
        out = best || perLine;
      }
    }
    if (wrapCache.size > 64) wrapCache.clear();
    wrapCache.set(key, out);
    return out;
  }
  M.wrapStory = wrapStory;

  // ---------- 2. Stage-matched Gothic Palettes & Architectural Moods ----------
  const MOODS = {
    nave: {
      top: '#090312', mid: '#1e0b2b', bot: '#311036',
      halo: [195, 58, 128], rim: '#ff6a88', key: 'rgba(255,190,210,0.16)',
      deep: 'rgba(12,4,20,0.68)', mist: [148, 72, 160],
      arch: 'nave', pKind: 'ember', pCol: ['rgba(255,140,170,0.72)', 'rgba(255,220,170,0.85)'],
      titleCol: '#ffe28a', accent: '#c98848'
    },
    blood: {
      top: '#120208', mid: '#320816', bot: '#4a0d1c',
      halo: [220, 38, 72], rim: '#ff5268', key: 'rgba(255,160,170,0.18)',
      deep: 'rgba(18,2,8,0.68)', mist: [175, 42, 70],
      arch: 'nave', pKind: 'ember', pCol: ['rgba(255,90,110,0.78)', 'rgba(255,210,160,0.82)'],
      titleCol: '#ffd88a', accent: '#c95050'
    },
    witch: {
      top: '#040a10', mid: '#0d2220', bot: '#15342c',
      halo: [78, 210, 148], rim: '#72ffb8', key: 'rgba(150,255,200,0.16)',
      deep: 'rgba(4,12,14,0.68)', mist: [70, 180, 130],
      arch: 'nave', pKind: 'spore', pCol: ['rgba(120,255,180,0.72)', 'rgba(210,255,230,0.82)'],
      titleCol: '#e4f090', accent: '#58b88a'
    },
    crypt: {
      top: '#040912', mid: '#0e1f30', bot: '#173042',
      halo: [92, 165, 205], rim: '#88d4ff', key: 'rgba(170,220,255,0.17)',
      deep: 'rgba(5,10,18,0.70)', mist: [88, 148, 182],
      arch: 'crypt', pKind: 'spore', pCol: ['rgba(140,210,245,0.65)', 'rgba(210,190,255,0.78)'],
      titleCol: '#ffe28a', accent: '#6a9ab8'
    },
    ossuary: {
      top: '#120308', mid: '#2c0a14', bot: '#42101a',
      halo: [205, 52, 74], rim: '#ff7c6a', key: 'rgba(255,210,180,0.18)',
      deep: 'rgba(18,4,8,0.68)', mist: [168, 54, 68],
      arch: 'ossuary', pKind: 'ember', pCol: ['rgba(255,130,110,0.72)', 'rgba(255,230,195,0.80)'],
      titleCol: '#ffe088', accent: '#c06858'
    },
    courtyard: {
      top: '#050816', mid: '#121c3a', bot: '#1f2b4c',
      halo: [148, 178, 240], rim: '#b8d4ff', key: 'rgba(210,230,255,0.20)',
      deep: 'rgba(6,9,22,0.68)', mist: [125, 150, 215],
      arch: 'courtyard', pKind: 'ash', pCol: ['rgba(185,210,255,0.68)', 'rgba(245,248,255,0.82)'],
      titleCol: '#ffe698', accent: '#8ca4d8'
    },
    belfry: {
      top: '#0a0714', mid: '#201630', bot: '#32203e',
      halo: [176, 118, 210], rim: '#e0a4ff', key: 'rgba(245,205,255,0.18)',
      deep: 'rgba(12,8,20,0.68)', mist: [148, 108, 176],
      arch: 'belfry', pKind: 'ash', pCol: ['rgba(220,175,255,0.68)', 'rgba(255,215,150,0.78)'],
      titleCol: '#ffe28a', accent: '#b888c8'
    },
    arena: {
      top: '#140604', mid: '#34130a', bot: '#4e1d0e',
      halo: [228, 96, 46], rim: '#ff9648', key: 'rgba(255,200,140,0.20)',
      deep: 'rgba(20,6,4,0.68)', mist: [196, 86, 42],
      arch: 'arena', pKind: 'ember', pCol: ['rgba(255,148,68,0.80)', 'rgba(255,228,150,0.88)'],
      titleCol: '#ffe288', accent: '#d47c40'
    },
    necropolis: {
      top: '#030d08', mid: '#0b2618', bot: '#133b24',
      halo: [74, 212, 128], rim: '#74ffaa', key: 'rgba(165,255,195,0.17)',
      deep: 'rgba(4,14,9,0.68)', mist: [70, 176, 110],
      arch: 'necropolis', pKind: 'spore', pCol: ['rgba(116,255,168,0.74)', 'rgba(220,255,225,0.82)'],
      titleCol: '#ffe690', accent: '#5ab87a'
    },
    kennels: {
      top: '#140402', mid: '#360e06', bot: '#561808',
      halo: [245, 92, 30], rim: '#ff8a38', key: 'rgba(255,195,120,0.22)',
      deep: 'rgba(20,5,2,0.66)', mist: [220, 78, 28],
      arch: 'kennels', pKind: 'ember', pCol: ['rgba(255,120,40,0.88)', 'rgba(255,226,120,0.92)'],
      titleCol: '#ffe080', accent: '#e07834'
    },
    cathedral: {
      top: '#040914', mid: '#0f1e36', bot: '#1b304e',
      halo: [110, 170, 235], rim: '#92d0ff', key: 'rgba(195,230,255,0.20)',
      deep: 'rgba(5,10,20,0.68)', mist: [96, 146, 202],
      arch: 'cathedral', pKind: 'rain', pCol: ['rgba(155,205,255,0.58)', 'rgba(220,240,255,0.78)'],
      titleCol: '#ffe490', accent: '#7aa8d8'
    },
    throne: {
      top: '#070312', mid: '#1a0c30', bot: '#281442',
      halo: [130, 232, 162], rim: '#98ffbe', key: 'rgba(195,255,215,0.18)',
      deep: 'rgba(8,3,18,0.70)', mist: [115, 80, 178],
      arch: 'throne', pKind: 'spore', pCol: ['rgba(136,255,176,0.78)', 'rgba(205,175,255,0.78)'],
      titleCol: '#ffe898', accent: '#9888d4'
    }
  };

  // ---------- 3. Offscreen Chiaroscuro Boss Cache (zero per-frame filter cost) ----------
  const sprCache = new Map();
  function getBossCache(im, key, mood) {
    let e = sprCache.get(key);
    if (e && e.im === im) return e;
    const sw = im.width, sh = im.height;
    if (!sw || !sh) return null;

    const rim = document.createElement('canvas');
    rim.width = sw; rim.height = sh;
    const rx = rim.getContext('2d');
    rx.imageSmoothingEnabled = false;
    rx.drawImage(im, 0, 0);
    rx.globalCompositeOperation = 'source-in';
    rx.fillStyle = mood.rim;
    rx.fillRect(0, 0, sw, sh);

    const lit = document.createElement('canvas');
    lit.width = sw; lit.height = sh;
    const lx = lit.getContext('2d');
    lx.imageSmoothingEnabled = false;
    lx.drawImage(im, 0, 0);
    lx.globalCompositeOperation = 'source-atop';
    const g = lx.createLinearGradient(0, 0, 0, sh);
    g.addColorStop(0.00, mood.key);
    g.addColorStop(0.32, 'rgba(0,0,0,0)');
    g.addColorStop(0.68, 'rgba(0,0,0,0.14)');
    g.addColorStop(1.00, mood.deep);
    lx.fillStyle = g;
    lx.fillRect(0, 0, sw, sh);

    const dark = document.createElement('canvas');
    dark.width = sw; dark.height = sh;
    const dx = dark.getContext('2d');
    dx.imageSmoothingEnabled = false;
    dx.drawImage(im, 0, 0);
    dx.globalCompositeOperation = 'source-in';
    dx.fillStyle = mood.top;
    dx.fillRect(0, 0, sw, sh);

    e = { im, rim, lit, dark };
    sprCache.set(key, e);
    M.stats.cacheBuilt++;
    return e;
  }

  // ---------- 4. Gothic Architectural Silhouettes (pixel-crisp, zero Math.random) ----------
  function drawGothicArchFrame(ctx, cx, col1, col2) {
    const lx = 20, rx = 460;
    ctx.fillStyle = col1;
    ctx.fillRect(lx, 24, 34, 162);
    ctx.fillRect(rx - 34, 24, 34, 162);
    ctx.fillStyle = col2;
    ctx.fillRect(lx + 34, 32, 10, 154);
    ctx.fillRect(rx - 44, 32, 10, 154);
    ctx.fillRect(lx + 26, 26, 22, 6);
    ctx.fillRect(rx - 48, 26, 22, 6);
    ctx.fillStyle = col1;
    ctx.beginPath();
    ctx.moveTo(lx + 34, 24);
    ctx.lineTo(cx - 108, 24);
    ctx.quadraticCurveTo(lx + 54, 44, lx + 44, 102);
    ctx.lineTo(lx + 34, 102);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(rx - 34, 24);
    ctx.lineTo(cx + 108, 24);
    ctx.quadraticCurveTo(rx - 54, 44, rx - 44, 102);
    ctx.lineTo(rx - 34, 102);
    ctx.closePath();
    ctx.fill();
  }

  function drawStageArchitecture(ctx, t, mood) {
    const cx = W / 2;
    const hr = mood.halo[0], hg = mood.halo[1], hb = mood.halo[2];
    const a = mood.arch;

    if (a === 'nave') {
      ctx.fillStyle = rgba(hr, hg, hb, 0.13);
      ctx.beginPath();
      ctx.moveTo(cx - 56, 178); ctx.lineTo(cx - 56, 68);
      ctx.quadraticCurveTo(cx - 56, 30, cx, 24);
      ctx.quadraticCurveTo(cx + 56, 30, cx + 56, 68);
      ctx.lineTo(cx + 56, 178); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(10,4,16,0.55)';
      ctx.fillRect(cx - 1, 26, 2, 150);
      ctx.fillRect(cx - 28, 44, 2, 132);
      ctx.fillRect(cx + 26, 44, 2, 132);
      ctx.fillRect(cx - 56, 86, 112, 2);
      ctx.fillRect(cx - 56, 128, 112, 2);
      for (const sx of [106, 374]) {
        const sw = Math.sin(t * 0.9 + sx) * 2;
        ctx.fillStyle = 'rgba(14,6,22,0.75)';
        ctx.fillRect(Math.round(sx + sw * 0.4), 24, 2, 54);
        ctx.fillRect(Math.round(sx - 4 + sw), 76, 10, 8);
        ctx.fillStyle = rgba(hr, hg, hb, 0.35);
        ctx.fillRect(Math.round(sx - 2 + sw), 78, 6, 3);
      }
      drawGothicArchFrame(ctx, cx, '#0a0312', '#170822');
    } else if (a === 'crypt') {
      ctx.fillStyle = '#07111c';
      for (const ax of [88, 392]) {
        ctx.fillRect(ax - 22, 42, 44, 144);
        ctx.fillStyle = '#0b1a29';
        ctx.beginPath(); ctx.arc(ax, 84, 14, Math.PI, 0); ctx.lineTo(ax + 14, 146); ctx.lineTo(ax - 14, 146); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#07111c';
      }
      drawGothicArchFrame(ctx, cx, '#050c16', '#0e1e2e');
      ctx.strokeStyle = 'rgba(175,215,240,0.16)';
      ctx.lineWidth = 1;
      for (const side of [-1, 1]) {
        const ox = side < 0 ? 54 : 426;
        for (let i = 0; i < 4; i++) {
          ctx.beginPath(); ctx.moveTo(ox, 25); ctx.lineTo(ox + side * (24 + i * 14), 25 + (3 - i) * 14); ctx.stroke();
        }
        ctx.beginPath(); ctx.moveTo(ox, 44); ctx.quadraticCurveTo(ox + side * 22, 46, ox + side * 38, 25); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(ox, 62); ctx.quadraticCurveTo(ox + side * 34, 62, ox + side * 56, 25); ctx.stroke();
      }
    } else if (a === 'ossuary') {
      drawGothicArchFrame(ctx, cx, '#120308', '#260912');
      for (let r = 0; r < 5; r++) {
        const ny = 38 + r * 27;
        for (const nx of [26, 44, 422, 440]) {
          ctx.fillStyle = '#090105';
          ctx.fillRect(nx, ny, 12, 16);
          ctx.fillStyle = 'rgba(225,185,172,0.28)';
          ctx.fillRect(nx + 2, ny + 3, 8, 7);
          ctx.fillRect(nx + 3, ny + 10, 6, 3);
          ctx.fillStyle = '#090105';
          ctx.fillRect(nx + 3, ny + 5, 2, 2);
          ctx.fillRect(nx + 7, ny + 5, 2, 2);
        }
      }
    } else if (a === 'courtyard') {
      const mx = cx, my = 86;
      ctx.fillStyle = 'rgba(185,210,255,0.12)';
      ctx.beginPath(); ctx.arc(mx, my, 64, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(218,232,255,0.20)';
      ctx.beginPath(); ctx.arc(mx, my, 48, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(14,22,46,0.45)';
      const cd = (t * 6) % 160;
      ctx.fillRect(Math.round(cx - 110 + cd * 0.4), 56, 68, 6);
      ctx.fillRect(Math.round(cx + 30 - cd * 0.35), 94, 74, 7);
      ctx.fillStyle = '#070a18';
      for (let x = 28; x <= 116; x += 12) { ctx.fillRect(x, 86, 2, 100); ctx.fillRect(x - 1, 82, 4, 4); }
      for (let x = 364; x <= 452; x += 12) { ctx.fillRect(x, 86, 2, 100); ctx.fillRect(x - 1, 82, 4, 4); }
      ctx.fillRect(20, 104, 104, 3); ctx.fillRect(356, 104, 104, 3);
      ctx.fillRect(20, 152, 104, 3); ctx.fillRect(356, 152, 104, 3);
      ctx.fillRect(20, 48, 22, 138); ctx.fillRect(438, 48, 22, 138);
      ctx.fillRect(108, 64, 14, 122); ctx.fillRect(358, 64, 14, 122);
    } else if (a === 'belfry') {
      ctx.fillStyle = '#120b1e';
      ctx.fillRect(cx - 64, 24, 128, 6);
      ctx.fillRect(cx - 5, 30, 10, 8);
      ctx.beginPath();
      ctx.moveTo(cx - 20, 38); ctx.lineTo(cx + 20, 38);
      ctx.quadraticCurveTo(cx + 28, 58, cx + 38, 68);
      ctx.lineTo(cx - 38, 68);
      ctx.quadraticCurveTo(cx - 28, 58, cx - 20, 38);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(215,175,245,0.16)';
      ctx.fillRect(cx - 32, 65, 64, 2);
      drawGothicArchFrame(ctx, cx, '#0b0616', '#1c112c');
      ctx.fillStyle = '#0b0616';
      for (const bx of [68, 86, 384, 402]) ctx.fillRect(bx, 136, 10, 50);
    } else if (a === 'arena') {
      ctx.fillStyle = '#180704';
      ctx.fillRect(20, 62, 88, 124);
      ctx.fillRect(372, 62, 88, 124);
      ctx.fillStyle = '#2d0f08';
      for (const ax of [48, 84, 396, 432]) {
        ctx.beginPath(); ctx.arc(ax, 92, 11, Math.PI, 0); ctx.lineTo(ax + 11, 134); ctx.lineTo(ax - 11, 134); ctx.closePath(); ctx.fill();
      }
      for (const bx of [98, 382]) {
        const fl = Math.sin(t * 9.5 + bx) * 2;
        ctx.fillStyle = 'rgba(255,130,45,0.22)';
        ctx.beginPath(); ctx.arc(bx, 114, 22 + fl, 0, TAU); ctx.fill();
        ctx.fillStyle = '#120503';
        ctx.fillRect(bx - 10, 122, 20, 8);
        ctx.fillRect(bx - 4, 130, 8, 56);
        ctx.fillStyle = '#ff7828';
        ctx.beginPath(); ctx.moveTo(bx - 7, 122); ctx.lineTo(bx, 104 + fl); ctx.lineTo(bx + 7, 122); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ffe078';
        ctx.beginPath(); ctx.moveTo(bx - 3, 122); ctx.lineTo(bx, 111 + fl * 0.6); ctx.lineTo(bx + 3, 122); ctx.closePath(); ctx.fill();
      }
    } else if (a === 'necropolis') {
      ctx.strokeStyle = rgba(116, 255, 170, (0.16 + 0.05 * Math.sin(t * 2.1)).toFixed(3));
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(cx, 104, 62, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, 104, 52, 0, TAU); ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const ang = i * (TAU / 8) + t * 0.14;
        ctx.fillStyle = 'rgba(130,255,180,0.28)';
        ctx.fillRect(Math.round(cx + Math.cos(ang) * 57) - 1, Math.round(104 + Math.sin(ang) * 57) - 1, 3, 3);
      }
      ctx.fillStyle = '#05140c';
      ctx.fillRect(20, 72, 46, 114);
      ctx.beginPath(); ctx.moveTo(18, 72); ctx.lineTo(43, 46); ctx.lineTo(68, 72); ctx.closePath(); ctx.fill();
      ctx.fillRect(414, 72, 46, 114);
      ctx.beginPath(); ctx.moveTo(412, 72); ctx.lineTo(437, 46); ctx.lineTo(462, 72); ctx.closePath(); ctx.fill();
      for (const gx of [88, 112, 368, 392]) { ctx.fillRect(gx, 118, 3, 68); ctx.fillRect(gx - 6, 126, 15, 3); }
    } else if (a === 'kennels') {
      const fg = ctx.createLinearGradient(0, 128, 0, 186);
      fg.addColorStop(0, 'rgba(255,90,20,0)');
      fg.addColorStop(1, rgba(255, 96, 24, (0.26 + 0.06 * Math.sin(t * 4.5)).toFixed(3)));
      ctx.fillStyle = fg; ctx.fillRect(20, 128, 440, 58);
      ctx.fillStyle = '#120402';
      for (const bx of [32, 52, 72, 92, 388, 408, 428, 448]) ctx.fillRect(bx, 24, 5, 162);
      ctx.fillRect(20, 56, 86, 5); ctx.fillRect(374, 56, 86, 5);
      ctx.fillRect(20, 124, 86, 5); ctx.fillRect(374, 124, 86, 5);
      for (const cx2 of [118, 362]) {
        for (let y = 24; y < 126; y += 10) {
          ctx.fillStyle = '#1e0905'; ctx.fillRect(cx2 - 3, y, 6, 7);
          ctx.fillStyle = '#4c1b0e'; ctx.fillRect(cx2 - 1, y + 1, 2, 5);
        }
      }
    } else if (a === 'cathedral') {
      const bolt = Math.pow(Math.max(0, Math.sin(t * 1.7) * Math.sin(t * 5.3)), 8);
      if (bolt > 0.05) {
        ctx.fillStyle = rgba(170, 215, 255, (bolt * 0.22).toFixed(3));
        ctx.fillRect(20, 24, 440, 162);
      }
      ctx.strokeStyle = 'rgba(130,185,245,0.22)';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(cx, 88, 54, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, 88, 34, 0, TAU); ctx.stroke();
      for (let i = 0; i < 12; i++) {
        const ang = i * (TAU / 12);
        ctx.beginPath(); ctx.moveTo(cx + Math.cos(ang) * 14, 88 + Math.sin(ang) * 14);
        ctx.lineTo(cx + Math.cos(ang) * 54, 88 + Math.sin(ang) * 54); ctx.stroke();
      }
      drawGothicArchFrame(ctx, cx, '#060c1a', '#101d34');
    } else if (a === 'throne') {
      ctx.strokeStyle = rgba(138, 255, 180, (0.18 + 0.06 * Math.sin(t * 2.2)).toFixed(3));
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(cx, 84, 58, 0, TAU); ctx.stroke();
      ctx.fillStyle = '#090416';
      for (const [sx, sh] of [[34, 150], [66, 134], [96, 110], [384, 110], [414, 134], [446, 150]]) {
        ctx.beginPath();
        ctx.moveTo(sx - 12, 186); ctx.lineTo(sx - 7, 186 - sh + 16);
        ctx.lineTo(sx, 186 - sh); ctx.lineTo(sx + 7, 186 - sh + 16);
        ctx.lineTo(sx + 12, 186); ctx.closePath(); ctx.fill();
      }
      for (let i = 0; i < 4; i++) {
        const sw = 280 - i * 32, sy = 178 - i * 6;
        ctx.fillStyle = i % 2 ? '#160b28' : '#1f1038';
        ctx.fillRect(Math.round(cx - sw / 2), sy, sw, 6);
        ctx.fillStyle = 'rgba(138,255,180,0.10)';
        ctx.fillRect(Math.round(cx - sw / 2), sy, sw, 1);
      }
    }
  }

  function drawParticles(ctx, t, mood) {
    const kind = mood.pKind, cols = mood.pCol;
    if (kind === 'rain') {
      ctx.strokeStyle = cols[0];
      ctx.lineWidth = 1;
      for (let i = 0; i < 28; i++) {
        const x = 24 + ((i * 53 + t * (48 + (i % 4) * 14)) % 432);
        const y = 24 + ((i * 37 + t * (150 + (i % 5) * 28)) % 162);
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 9); ctx.stroke();
      }
      return;
    }
    const n = kind === 'ember' ? 34 : 28;
    for (let i = 0; i < n; i++) {
      const spd = kind === 'ember' ? (18 + (i % 6) * 7) : (9 + (i % 5) * 4);
      const y = kind === 'ash'
        ? 26 + ((t * spd + i * 29) % 158)
        : 184 - ((t * spd + i * 31) % 158);
      const drift = Math.sin(t * (0.7 + (i % 4) * 0.25) + i * 1.7) * (kind === 'ember' ? 9 : 13);
      const x = 26 + ((i * 47 + Math.round(drift) + 428) % 428);
      const sz = (i % 5 === 0) ? 2 : 1;
      ctx.fillStyle = (i % 3 === 0) ? cols[1] : cols[0];
      ctx.fillRect(Math.round(x), Math.round(y), sz, sz);
    }
  }

  // ---------- 5. Enhanced m10_chapter Renderer ----------
  function drawChapterRich(ctx, t, pn) {
    M.stats.artDraws++;
    const thKey = (pn && pn.th) || 'nave';
    const mood = MOODS[thKey] || MOODS.nave;
    const cx = W / 2;
    const hr = mood.halo[0], hg = mood.halo[1], hb = mood.halo[2];

    // 1) Deep multi-stop atmospheric chamber gradient
    const bg = ctx.createLinearGradient(0, 0, 0, 186);
    bg.addColorStop(0.00, mood.top);
    bg.addColorStop(0.55, mood.mid);
    bg.addColorStop(1.00, mood.bot);
    ctx.fillStyle = bg;
    ctx.fillRect(20, 0, W - 40, 186);

    // 2) Soft radial backlight halo + volumetric shafts behind boss
    const pulse = 1 + Math.sin(t * 1.8) * 0.05;
    const rg = ctx.createRadialGradient(cx, 104, 12, cx, 104, 118 * pulse);
    rg.addColorStop(0.00, rgba(hr, hg, hb, 0.34));
    rg.addColorStop(0.45, rgba(hr, hg, hb, 0.14));
    rg.addColorStop(1.00, rgba(hr, hg, hb, 0));
    ctx.fillStyle = rg;
    ctx.fillRect(20, 0, W - 40, 186);

    ctx.save();
    ctx.fillStyle = rgba(hr, hg, hb, 0.055);
    for (let i = -2; i <= 2; i++) {
      const sway = Math.sin(t * 0.65 + i) * 5;
      const topX = cx + i * 24 + sway;
      const botX = cx + i * 58 + sway * 1.6;
      ctx.beginPath();
      ctx.moveTo(topX - 6, 24); ctx.lineTo(topX + 6, 24);
      ctx.lineTo(botX + 18, 186); ctx.lineTo(botX - 18, 186);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();

    // 3) Stage-specific gothic architectural silhouettes
    drawStageArchitecture(ctx, t, mood);

    // 4) Chiaroscuro rim-lit boss reveal (framed cleanly BELOW the title banner)
    const ed = typeof EDEF !== 'undefined' && pn && pn.boss && EDEF[pn.boss];
    const sprName = (ed && ed.spr) || ('s_' + (pn && pn.boss));
    const im = typeof Engine !== 'undefined' && Engine.imgs && Engine.imgs[sprName];
    if (im && im.width && im.height) {
      const cached = getBossCache(im, sprName + ':' + thKey, mood);
      const maxH = 152, maxW = 216;
      const sc = Math.min(maxH / im.height, maxW / im.width);
      const w = Math.round(im.width * sc), h = Math.round(im.height * sc);
      const rev = Math.min(1, t / 1.35);
      const ease = 1 - Math.pow(1 - rev, 3);
      const bob = Math.sin(t * 1.85) * 1.5 * ease;
      const dx = Math.round(cx - w / 2);
      const dy = Math.round(182 - h + (1 - ease) * 9 + bob);

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      if (cached) {
        const rimA = (0.26 + 0.08 * Math.sin(t * 2.3)) * (0.4 + 0.6 * ease);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = rimA;
        ctx.drawImage(cached.rim, dx - 2, dy - 1, w, h);
        ctx.drawImage(cached.rim, dx + 2, dy - 1, w, h);
        ctx.globalAlpha = rimA * 1.15;
        ctx.drawImage(cached.rim, dx, dy - 2, w, h);

        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = Math.min(1, 0.35 + 0.65 * ease);
        ctx.drawImage(cached.lit, dx, dy, w, h);

        if (ease < 0.99) {
          ctx.globalAlpha = (1 - ease) * 0.52;
          ctx.drawImage(cached.dark, dx, dy, w, h);
        }
      } else {
        ctx.globalAlpha = ease;
        ctx.drawImage(im, dx, dy, w, h);
      }
      ctx.restore();
    }

    // 5) Rolling pedestal ground mist overlapping lower feet
    const mr = mood.mist[0], mg = mood.mist[1], mb = mood.mist[2];
    const mgGrad = ctx.createLinearGradient(0, 148, 0, 186);
    mgGrad.addColorStop(0, rgba(mr, mg, mb, 0));
    mgGrad.addColorStop(0.55, rgba(mr, mg, mb, 0.16));
    mgGrad.addColorStop(1, 'rgba(0,0,0,0.62)');
    ctx.fillStyle = mgGrad;
    ctx.fillRect(20, 148, W - 40, 38);
    for (let i = 0; i < 4; i++) {
      const mx = 20 + ((i * 124 + t * (8 + i * 3)) % 460) - 40;
      const my = 166 + (i % 2) * 8;
      ctx.fillStyle = rgba(mr, mg, mb, 0.09);
      ctx.beginPath(); ctx.ellipse(mx, my, 76, 11, 0, 0, TAU); ctx.fill();
    }

    // 6) Deterministic atmospheric particles
    drawParticles(ctx, t, mood);

    // 7) Subtle gothic vignette framing
    const vig = ctx.createRadialGradient(cx, 102, 108, cx, 102, 245);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.58)');
    ctx.fillStyle = vig;
    ctx.fillRect(20, 0, W - 40, 186);

    // 8) Ornate top chapter banner + crisp 8px title
    ctx.fillStyle = 'rgba(4,2,8,0.78)';
    ctx.fillRect(20, 0, W - 40, 25);
    ctx.fillStyle = mood.accent;
    ctx.fillRect(36, 24, W - 72, 1);
    ctx.fillStyle = mood.titleCol;
    for (const fx of [36, W - 38]) ctx.fillRect(fx, 23, 3, 3);
    ctx.fillStyle = mood.accent;
    ctx.fillRect(23, 28, 7, 1); ctx.fillRect(23, 28, 1, 7);
    ctx.fillRect(W - 30, 28, 7, 1); ctx.fillRect(W - 24, 28, 1, 7);
    ctx.fillRect(23, 182, 7, 1); ctx.fillRect(23, 176, 1, 7);
    ctx.fillRect(W - 30, 182, 7, 1); ctx.fillRect(W - 24, 176, 1, 7);

    const title = (pn && pn.title) || '';
    if (typeof _text0 === 'function') {
      _text0(ctx, title, cx, 8, mood.titleCol, 'center', 1, '#12040e');
    } else {
      text(ctx, title, cx, 8, mood.titleCol, 'center');
    }
  }

  // ---------- 6. Pure 8px Story Text Redraw (fndS61type) ----------
  function drawPure8pxStory(ctx, UI, pn) {
    M.stats.typeDraws++;
    const wrapped = wrapStory(pn.lines);
    const nLines = wrapped.length;
    const y0 = nLines <= 1 ? 216 : nLines === 2 ? 210 : nLines === 3 ? 206 : 203;
    const lh = nLines <= 2 ? 13 : nLines === 3 ? 11 : 10;

    // Clear ONLY the story text band (y = 201..240); preserves gold hairline at y=200 & pips at y=242
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 201, W, 40);

    let n = Math.floor((UI.t || 0) * 42);
    const draw8 = typeof _text0 === 'function'
      ? (s, px, yy) => _text0(ctx, s, px, yy, '#f0e0ff', 'left', 1, '#1a0612')
      : (s, px, yy) => tfDrawLine(ctx, s, px, yy, '#f0e0ff', 1, 8, '#1a0612');

    for (let i = 0; i < nLines; i++) {
      const fullLine = wrapped[i];
      const shown = fullLine.slice(0, Math.max(0, n));
      n -= fullLine.length + 1;
      if (shown) {
        const px = Math.round(W / 2 - fullLine.length * 4);
        draw8(shown, px, y0 + i * lh);
      }
    }
  }

  // ---------- 7. Wire Hooks ----------
  if (artOn && window.M10 && M10.storyArt && typeof M10.storyArt.m10_chapter === 'function') {
    M._origChapter = M10.storyArt.m10_chapter;
    M10.storyArt.m10_chapter = drawChapterRich;
  }

  if (typeOn && window.M9 && typeof M9.sceneDraw === 'function') {
    const _sd = M9.sceneDraw;
    M9.sceneDraw = function (ctx) {
      _sd.apply(this, arguments);
      try {
        const UI = M9.ui, pn = UI && UI.scene && UI.scene[UI.p];
        if (pn && pn.lines && pn.lines.length) drawPure8pxStory(ctx, UI, pn);
      } catch (e) { M.err = String(e); }
    };
  }
})();
