// ===== menutheme: Nov 28 main theme as the title / main-menu song =====
// Format-converted copy of music/incoming/main_theme_nov28.m4a (original is never moved or edited).
// ?menutheme=0 keeps m15th "The Unyielding" on the title screen.
// ?theme=0 still disables m15th and this file (Bighouse title).
// Victory / credits stay on The Unyielding opening. This track is title / menu only.
// Loop: first play starts at 0 (the quiet intro + build), then 17.672 -> 207.184
// (56 bars at 70.919 BPM) with a 2-beat equal-power crossfade. Playback vol 0.60
// matches The Unyielding's effective loudness (encoded file is -16.0 LUFS).
// Include this file last (after debug.js) so the fileMusic wrap is the outermost
// one, and so later directors (m19xf, m21l) cannot swallow the loop seam.
(function () {
  const MT = window.MENUTHEME = {
    on: false, err: null, vol: 0.60, bpm: 70.919,
    loop: { start: 17.672, end: 207.184, xf: 1.692 }
  };
  if (/[?&]menutheme=0(?:&|$)/.test(location.search) || /[?&]theme=0(?:&|$)/.test(location.search) || typeof SFX === 'undefined') return;
  MT.on = true;
  const L = MT.loop, TRACK = 'trk:menutheme', VOL = MT.vol;
  try {
    function putBuf(name, b, vol, xf) {
      SFX.buf[name] = b; if (vol != null) SFX.fileVol[name] = vol; if (xf != null) SFX.fileXF[name] = xf;
    }
    // m22 pub: the public repo cannot carry binary audio, so when both files 404 load the same m4a from
    // js/menutheme_a0.js + a1.js (base64, pub-only). Never loaded when the files exist (live / Mac).
    function dataFB(name, vol, xf) {
      if (MT.dataTried) return; MT.dataTried = true;
      const parts = ['js/menutheme_a0.js', 'js/menutheme_a1.js']; let n = 0;
      const dec = () => {
        try {
          const A = window.MENUTHEME_B64; if (!A || A.length < parts.length || !SFX.ctx) return;
          const bin = atob(A.join('')); window.MENUTHEME_B64 = null; const u = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
          SFX.ctx.decodeAudioData(u.buffer, b => { putBuf(name, b, vol, xf); MT.src = 'data'; try { if (typeof G !== 'undefined' && G.state === 'title') SFX.fileMusic(false); } catch (e) { } }, () => { });
        } catch (e) { MT.err = String(e); }
      };
      for (const src of parts) { const s = document.createElement('script'); s.src = src + '?v=m22'; s.onload = () => { if (++n === parts.length) dec(); }; document.head.appendChild(s); }
    }
    function fetchTrack(name, files, vol, xf) {
      const tryF = k => fetch('audio/' + files[k]).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
        .then(ab => new Promise((ok, no) => SFX.ctx.decodeAudioData(ab, ok, no)))
        .then(b => {
          putBuf(name, b, vol, xf); MT.src = 'file';
          try { if (typeof G !== 'undefined' && G.state === 'title') SFX.fileMusic(false); } catch (e) { }
        })
        .catch(() => { if (k + 1 < files.length) return tryF(k + 1); dataFB(name, vol, xf); });
      const go = () => { if (!SFX.ctx) { setTimeout(go, 40); return; } tryF(0); };
      go();
    }
    fetchTrack(TRACK, ['title_menutheme.m4a', 'title_menutheme.mp3'], VOL, L.xf);

    function hook() {
      if (typeof SFX === 'undefined' || typeof SFX.fileMusic !== 'function' || SFX.fileMusic._menutheme) return;
      const _slots = SFX.musicSlots;
      SFX.musicSlots = function (boss) {
        const base = _slots.call(this, boss);
        const M = this.musicMap || (this.musicMap = {});
        M.title = 'menutheme';
        return base;
      };

      const _mv = SFX.musVoice;
      SFX.musVoice = function (fm, t0) {
        const off = fm.off || 0;
        if (!off || fm.name !== TRACK) return _mv.call(this, fm, t0);
        const c = this.ctx, s = c.createBufferSource(); s.buffer = fm.buf;
        const g = c.createGain(); g.gain.value = 0;
        s.connect(g); g.connect(fm.g); s.start(t0, off);
        const v = { s, g, t0, next: false, off }; fm.v.push(v); return v;
      };

      const _fm = SFX.fileMusic;
      SFX.fileMusic = function (boss) {
        try {
          const want = this.musicWant(boss);
          if (want !== TRACK || !this.buf[TRACK]) return _fm.call(this, boss);
          const c = this.ctx, now = c.currentTime;
          const vol = n => (this.muted || !this.musicOn ? 0 : (this.fileVol[n] ?? 0.5));
          const fadeOut = (fm, tc) => { if (!fm) return; fm.g.gain.cancelScheduledValues(now); fm.g.gain.setTargetAtTime(0, now, tc); for (const v of fm.v) setTimeout(() => { try { v.s.stop(); } catch (e) { } }, tc * 6000); };
          const XF = L.xf, body = L.end - L.start;
          if (this.fm && this.fm.name === want) {
            const fm = this.fm; fm.g.gain.setTargetAtTime(vol(want), now, 0.25);
            const cur = fm.v[fm.v.length - 1];
            const dur = (cur.off ? body : L.end - (cur.off || 0));
            if (!cur.next && now > cur.t0 + dur - XF - 1.0) {
              const t1 = cur.t0 + dur - XF; cur.next = true;
              fm.off = L.start;
              const nv = this.musVoice(fm, t1);
              fm.off = 0;
              const N = 16, cu = new Float32Array(N), cd = new Float32Array(N);
              for (let i = 0; i < N; i++) { const x = i / (N - 1); cu[i] = Math.sin(x * Math.PI / 2); cd[i] = Math.cos(x * Math.PI / 2); }
              nv.g.gain.setValueCurveAtTime(cu, t1, XF); cur.g.gain.setValueCurveAtTime(cd, t1, XF);
              setTimeout(() => { try { cur.s.stop(); } catch (e) { } fm.v = fm.v.filter(v => v !== cur); }, (t1 - now + XF + 0.5) * 1000);
            }
            return true;
          }
          if (this.fm) fadeOut(this.fm, this.xfOut ?? 0.6);
          const g = c.createGain(); g.gain.value = 0.0001; g.connect(this.musBus || this.master);
          const buf = this.buf[want], fm = { name: want, g, buf, v: [], xf: XF, off: 0 };
          const v0 = this.musVoice(fm, now + 0.05); v0.g.gain.value = 1;
          g.gain.setTargetAtTime(vol(want), now, this.xfIn ?? 0.7);
          this.fm = fm; return true;
        } catch (e) { MT.err = String(e && e.stack || e); return _fm.call(this, boss); }
      };
      SFX.fileMusic._menutheme = 1;
    }
    hook();
    setTimeout(hook, 0);
    setTimeout(hook, 50);
  } catch (e) { MT.err = String(e && e.stack || e); }
})();
