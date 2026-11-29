// ===== m23: consistency polish. Same game, same art; text and panels line up and read the same everywhere.
// Master kill: ?m23=0. Per item:
//   ?m23photo=0  photosensitivity notice drawn in the game's own pixel font + panel (was an HTML serif page)
//   ?m23title=0  title corners: hints/labels sit inside the gold trim, nothing overlaps, menu footer stays on screen
//   ?m23slash=0  counters read "12/35" everywhere (HUD already did); results "12/35 (34%)"
//   ?m23tip=0    first-time tip box sits at the top under the toasts instead of across the hands
//   ?m23dmg=0    damage-number pop is a crisp cross-fade between whole sizes (no 4x->3x->2x jumps under the zoom)
//   ?m23photokey=0 bug fix: the Enter/Space/Esc that closes the notice no longer also picks NEW RUN behind it
//   ?m23small=0  centred prompt sub-lines use the normal 8px font when they fit (condensed only when they don't)
(function () {
  const Q = new URLSearchParams(location.search);
  const off = Q.get('m23') === '0';
  const k = n => !off && Q.get('m23' + n) !== '0';
  const M = window.M23 = { on: !off, k: { photo: k('photo'), photokey: k('photokey'), title: k('title'), slash: k('slash'), tip: k('tip'), dmg: k('dmg'), small: k('small') }, n: { photo: 0, rh: 0, tip: 0 }, err: [] };
  function fail(t, e) { if (M.err.length < 20) M.err.push(t + ': ' + (e && e.message ? e.message : e)); }
  window.M23T = M.k.slash;   // read by game.js text() / m21zt cond()
  M.st = () => ({ on: M.on, k: Object.assign({}, M.k), n: Object.assign({}, M.n), err: M.err.slice(0, 5) });

  // ---------- tip box placement (used by m8 + m21o TIPS.draw) ----------
  // top centre, under any toasts and the in-play TEST BUILD tag; slides down 8px as it fades in (was: up from the hands)
  M.tipY = function (bh, t) {
    let top = window.M20LALL && M20LALL.on ? 36 : 30;   // under the stage plate (and the TEST BUILD tag in test links)
    if (typeof G !== 'undefined' && G.toastBot > top - 3 && G.toasts && G.toasts.length) top = Math.round(G.toastBot + 3);
    if (top + bh > 150) top = 150 - bh;
    M.n.tip++;
    return Math.round(top - (1 - Math.min(1, t * 5)) * 8);
  };

  // ---------- title menu: keep the footer line on screen ----------
  function titleFit() {
    try {
      if (!M.k.title || !window.M12 || !M12.TM || !M12.MENU) return;
      const TM = M12.TM; if (TM.rh !== 10 && TM.rh !== 9) return;
      const n = M12.MENU.length, foot = TM.y0 + n * 10 + 6;
      const want = foot + 8 > H - 7 ? 9 : 10;
      if (TM.rh !== want) { TM.rh = want; M.n.rh++; }
    } catch (e) { fail('titlefit', e); }
  }
  function hookTitle() {
    if (typeof drawTitle !== 'function' || drawTitle._m23) return;
    const _d = drawTitle;
    drawTitle = function () { titleFit(); return _d.apply(this, arguments); };
    for (const q of Object.keys(_d)) drawTitle[q] = _d[q];
    drawTitle._m23 = 1;
  }

  // ---------- photosensitivity notice in the game's pixel style ----------
  function photoCanvas(el) {
    if (el._m23) return; el._m23 = 1;
    const box = el.firstElementChild; if (!box) return;
    const read = () => Array.from(box.children).map(c => (c.textContent || '').trim());
    let parts = read(), last = '';
    if (parts.length < 4) return;
    box.style.visibility = 'hidden';
    const cv = document.createElement('canvas'); cv.width = 480; cv.height = 270;
    cv.style.cssText = 'position:absolute;image-rendering:pixelated;image-rendering:crisp-edges;pointer-events:none';
    let tries = 0;
    const place = () => {
      const sc = document.getElementById('screen'); const r = sc && sc.getBoundingClientRect();
      if (r && r.width > 10) { cv.style.left = r.left + 'px'; cv.style.top = r.top + 'px'; cv.style.width = r.width + 'px'; cv.style.height = r.height + 'px'; }
      else { cv.style.left = '0'; cv.style.top = '0'; cv.style.width = '100vw'; cv.style.height = '100vh'; }
    };
    const paint = () => {
      const im = typeof Engine !== 'undefined' && Engine.imgs && Engine.imgs.font8;
      if (!im || !(im.width > 0) || (im.complete === false) || typeof text !== 'function' || typeof fitBlock !== 'function') {
        if (++tries < 200) return setTimeout(paint, 30);
        box.style.visibility = ''; cv.remove(); return;   // fonts never came: keep the HTML notice
      }
      try {
        parts = read(); last = parts.join('|');
        const c = cv.getContext('2d'); c.imageSmoothingEnabled = false; c.clearRect(0, 0, 480, 270);
        const w = 316, h = 132, x = 240 - w / 2, y = 135 - h / 2;
        // same glass panel as the title menu: dark fill, gold hairline, inner rule, corner ticks
        c.fillStyle = 'rgba(14,4,20,0.96)'; c.fillRect(x, y, w, h);
        c.strokeStyle = 'rgba(200,150,50,0.8)'; c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
        c.strokeStyle = 'rgba(80,40,20,0.7)'; c.strokeRect(x + 2.5, y + 2.5, w - 5, h - 5);
        c.fillStyle = '#f0c040';
        const tick = (px, py, dx, dy) => { c.fillRect(px, py, 8 * dx, 1); c.fillRect(px, py, 1, 8 * dy); };
        tick(x + 2, y + 2, 1, 1); tick(x + w - 3, y + 2, -1, 1); tick(x + 2, y + h - 3, 1, -1); tick(x + w - 3, y + h - 3, -1, -1);
        text(c, parts[0].toUpperCase(), 240, y + 10, '#c8a040', 'center');
        text(c, parts[1].toUpperCase(), 240, y + 24, '#ffe080', 'center');
        c.fillStyle = 'rgba(240,192,64,0.55)'; c.fillRect(x + 40, y + 36, w - 80, 1);
        fitBlock(c, parts[2], 240, y + 44, w - 28, 56, '#ece0f4', 'center', 1, 11);
        fitBlock(c, parts[3], 240, y + h - 28, w - 20, 18, '#a898c0', 'center');
        place(); M.n.photo++;
      } catch (e) { fail('photo', e); box.style.visibility = ''; cv.remove(); }
    };
    el.appendChild(cv); place(); paint();
    addEventListener('resize', place);
    // m21y rewrites the last line for controllers a moment later: repaint when the words change
    const iv = setInterval(() => { if (!el.isConnected) { clearInterval(iv); removeEventListener('resize', place); return; } if (last && read().join('|') !== last) paint(); }, 200);
  }
  // the key that closes the notice belongs to the notice: m21a closes it first, this swallows the same keydown
  let keyOn = false, goneAt = 0;
  function swallow(ev) {
    if (!(ev.code === 'Enter' || ev.code === 'Space' || ev.code === 'Escape' || ev.code === 'NumpadEnter')) return;
    if (document.getElementById('m21photo') || performance.now() - goneAt < 60) { ev.preventDefault(); ev.stopImmediatePropagation(); M.n.swallow = (M.n.swallow || 0) + 1; }
  }
  function keyGuard(up) {
    if (!M.k.photokey) return;
    if (up && !keyOn) { keyOn = true; addEventListener('keydown', swallow, true); }
    if (!up && keyOn) { goneAt = performance.now(); setTimeout(() => { if (!document.getElementById('m21photo')) { keyOn = false; removeEventListener('keydown', swallow, true); } }, 120); }
  }
  function watchPhoto() {
    const chk = () => { const el = document.getElementById('m21photo'); keyGuard(!!el); if (el && M.k.photo) photoCanvas(el); };
    if (!M.k.photo && !M.k.photokey) return;
    try { new MutationObserver(chk).observe(document.body, { childList: true }); } catch (e) { fail('mo', e); }
    chk();
  }

  function boot() {
    try { hookTitle(); } catch (e) { fail('title', e); }
    try { watchPhoto(); } catch (e) { fail('photo', e); }
  }
  if (document.body) boot(); else addEventListener('DOMContentLoaded', boot);
  setTimeout(() => { try { hookTitle(); } catch (e) { fail('title2', e); } }, 900);
})();
