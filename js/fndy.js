// ===== fndY (owner t665u: "theres still a weird noise that runs a few moments at the beginning of the first stage its kind of annoying")
//   ?fndY=0      master off = the fndX pin (8498295e): nothing below runs
//   ?fndYwake=0  only the wake-voice limiter is off.
// THE NOISE: the start-of-stage grace (m18gr.js:68, m20fix.js:34, m64g.js:59, fndb.js:135) keeps setting e.awake=false on the foes near the spawn
// every frame, and game.js:961 wakes them again every frame ("if (!e.awake && dist<10 && los) { e.awake=true; SFX.play('groan'|'screech'|...) }"),
// and SFX.enemyTick (audio.js:180) adds its own growl_<family> on the same !pa&&awake flip. Result: about 38 groan + screech retriggers a second
// (sample names m12_groan, m12_screech; each killed 0.1-0.26 s later by the voice limit) for the whole grace: a stuttering "machine-gun" groan.
// THE FIX: audio only. Each enemy's wake voice (the game.js:961 cry and the enemyTick growl) plays once, then that enemy's wake voice is held for 25 s
// of audio time. No game state, RNG, AI, map or timing change (audio uses no game RNG). Attack cries (windup) are untouched.
(function () {
  'use strict';
  const Q = location.search || '', z = k => new RegExp('[?&]' + k + '=0(&|$)').test(Q);
  const off = z('fndY');
  const M = window.FNDY = { on: !off, k: {}, n: {}, err: [], v: 'fndYa' };
  M.k.wake = !off && !z('fndYwake');
  M.st = () => ({ on: M.on, k: Object.assign({}, M.k), n: Object.assign({}, M.n), err: M.err.slice() });
  if (off || !M.k.wake) return;
  const cnt = k => { M.n[k] = (M.n[k] || 0) + 1; }, HOLD = 25;
  const WAKE = { groan: 1, screech: 1, giggle: 1, ghost: 1 };
  let tries = 0;
  const go = () => {
    try {
      if (typeof SFX === 'undefined' || !SFX.enemyTick || !SFX.play || !SFX.ev) { if (++tries < 300) setTimeout(go, 100); return; }
      if (SFX.__fndY) return; SFX.__fndY = 1;
      const _tick = SFX.enemyTick, _play = SFX.play, _ev = SFX.ev;
      let cur = null, curPa = true, pw = false;   // current enemy, and "this enemy's wake cry is already counted this tick"
      const now = () => (SFX.ctx ? SFX.ctx.currentTime : 0);
      SFX.enemyTick = function (e, dt, fn) {
        if (this.cap || !e) return _tick.apply(this, arguments);
        const prev = cur, prevPa = curPa, prevP = pw; cur = e; curPa = !!e.awake; pw = false;
        try { return _tick.apply(this, arguments); } finally { cur = prev; curPa = prevPa; pw = prevP; }
      };
      // a wake cry = a WAKE-name play inside a tick that started with e.awake=false and now has awake=true (game.js:961 sets it right before the play)
      SFX.play = function (name, vol) {
        try {
          if (cur && !curPa && this.cap && WAKE[name] && cur.awake) {
            const t = now();
            if (cur.fndyWT !== undefined && t - cur.fndyWT < HOLD) { cnt('wakeCryHeld'); return; }
            if (!pw) { cur.fndyWT = t; pw = true; cnt('wakeCry'); }
          }
        } catch (e) { M.err.length < 8 && M.err.push('play: ' + e.message); }
        return _play.apply(this, arguments);
      };
      SFX.ev = function (name, vol, hush, hd) {
        try {
          if (cur && this.cap && typeof name === 'string' && name.indexOf('growl_') === 0) {
            const t = now();
            if (cur.fndyGT !== undefined && t - cur.fndyGT < HOLD) { cnt('growlHeld'); return; }
            cur.fndyGT = t; cnt('growl');
          }
        } catch (e) { M.err.length < 8 && M.err.push('ev: ' + e.message); }
        return _ev.apply(this, arguments);
      };
      M.hooked = true;
    } catch (e) { M.err.push('hook: ' + e.message); }
  };
  go();
})();
