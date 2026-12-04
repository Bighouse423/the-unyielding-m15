'use strict';
// m51 public-only (mkpub injects this at the top of the public index; the Mac/dev
// tree does not include it). Title binaries are not in the git repo, so skip those
// fetches and let the existing packed menutheme / M15TH_AUDIO / M22SFX paths load
// instead — no 404s, original files on disk are never touched.
// Kill: ?m51audio=0 or ?m51=0.
(function () {
  if (/[?&]m51(audio)?=0(&|$)/.test(location.search || '')) return;
  window.M51_PUBAUDIO = 1;
  const _f = window.fetch;
  window.fetch = function (u, o) {
    try {
      const s = String(typeof u === 'string' ? u : (u && u.url) || '');
      if (/audio\/title_(menutheme|unyielding)[^/]*$/.test(s) || /audio\/sfx\/c2_ready\.(mp3|ogg)(?:\?|$)/.test(s))
        return Promise.reject(Object.assign(new Error('m51pub'), { m51pub: 1 }));
    } catch (e) { }
    return _f.apply(this, arguments);
  };
})();
