// ===== fndP8 (fndS8 round, owner pt719u/pt720u "get it to a 10", proposal 1): HD speed.
//   ?fndP8=0   off = fndS7a exactly (also ?fndS8=0). engine.js only gained two guarded lines (F8) that do nothing when this is off.
// In HD the floor and ceiling are lit per pixel with a bilinear lightmap: the most expensive pixels in the frame. Rows of floor or
// ceiling further than 'far' tiles away are now lit on every other screen row and the row in between copies the one above it
// (vertical half resolution at distance only). Walls, near floor/ceiling, sprites, the hero's weapons and the HUD are untouched,
// so the change is a slight softening of far floor texture only (owner-approved slight pixel change). Classic mode untouched.
(function () {
  'use strict';
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndP8') || z('fndS8');
  window.FNDP8 = { v: 'fndP8a', on: !off, far: 2.5, st() { return { on: this.on, far: this.far }; } };
})();
