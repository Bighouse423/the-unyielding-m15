// ===== m24: consistency + redundancy pass. Same game; same look; less waste.
// Master kill: ?m24=0. Per item:
//   ?m24words=0  menu footer prompts use one style everywhere: KEY in caps, action in lower case ("ESC back")
//                (codex, altar, seed entry and key-rebind prompts were the last all-caps ones)
//   ?m24plate=0  title: m18ui's subtitle box + "THE RUINED NAVE" were drawn every frame and then fully covered
//                by m20fix's opaque plate + the same text; the hidden first copy is skipped (pixel-identical)
//   ?m24adedup=0 audio: the title song + victory song were fetched AND decoded twice at boot (audio.json loader
//                and m15th both load them into the same slots); now one download + one decode is shared (same audio)
(function () {
  const Q = new URLSearchParams(location.search);
  const off = Q.get('m24') === '0';
  const k = n => !off && Q.get('m24' + n) !== '0';
  const M = window.M24 = { on: !off, k: { words: k('words'), plate: k('plate'), adedup: k('adedup') }, n: { words: 0, fetch: 0, dec: 0 }, err: [] };
  function fail(t, e) { if (M.err.length < 20) M.err.push(t + ': ' + (e && e.message ? e.message : e)); }
  M.st = () => ({ on: M.on, k: Object.assign({}, M.k), n: Object.assign({}, M.n), err: M.err.slice(0, 5) });

  // ---------- 1. one footer prompt style ----------
  const WORDS = new Map([
    ['LEFT/RIGHT TABS   UP/DOWN SCROLL   ESC BACK', 'LEFT/RIGHT tabs   UP/DOWN scroll   ESC back'],
    ['LEFT/RIGHT TABS   UP/DOWN   ENTER SELECT   ESC BACK', 'LEFT/RIGHT tabs   UP/DOWN   ENTER select   ESC back'],
    ['W/S/WHEEL SELECT   A/D TAB   ENTER/CLICK OFFER   ESC LEAVE', 'W/S/WHEEL select   A/D tab   ENTER/CLICK offer   ESC leave'],
    ['ENTER SET   ESC BACK', 'ENTER set   ESC back'],
    ['CROSS SET   CIRCLE BACK', 'CROSS set   CIRCLE back'],
    ['PRESS THE NEW KEY   ESC CANCELS', 'PRESS THE NEW KEY   ESC cancels'],
    ['PRESS A PAD BUTTON   ESC CANCELS', 'PRESS A PAD BUTTON   ESC cancels'],
  ]);
  function hookWords() {
    if (!M.k.words || typeof text !== 'function' || text._m24) return;
    const _t = text;
    const w = function (ctx, str) {
      if (typeof str === 'string' && str.length > 15) { const r = WORDS.get(str); if (r) { arguments[1] = r; M.n.words++; } }
      return _t.apply(this, arguments);
    };
    for (const q of Object.keys(_t)) w[q] = _t[q];
    w._m24 = 1; text = w;
  }

  // ---------- 3. audio: one download + one decode per file ----------
  if (M.k.adedup && window.fetch && window.BaseAudioContext) {
    try {
      const RE = /^audio\/[^?#]+\.(m4a|mp3|ogg)$/i, FET = new Map(), DEC = new Map(), TAG = new WeakMap();
      const _f = window.fetch;
      window.fetch = function (u) {
        if (typeof u !== 'string' || arguments.length > 1 || !RE.test(u)) return _f.apply(this, arguments);
        let e = FET.get(u);
        if (e) M.n.fetch++;
        else {
          // shared only while in flight: callers that ask after the bytes arrive get a normal fetch (http cache)
          const drop = () => { if (FET.get(u) === e) FET.delete(u); };
          e = _f.call(this, u).then(r => { if (!r.ok) { drop(); return r; } const ab = r.arrayBuffer(); ab.then(drop, drop); return { ok: true, status: r.status, ab }; }, x => { drop(); throw x; });
          FET.set(u, e);
        }
        return e.then(r => {
          if (!r || !r.ab) return r;
          // hand every caller its own copy (decodeAudioData detaches the bytes) tagged with the url
          return { ok: true, status: r.status, headers: new Headers(), arrayBuffer: () => r.ab.then(b => { const c = b.slice(0); TAG.set(c, u); return c; }) };
        });
      };
      const P = BaseAudioContext.prototype, _d = P.decodeAudioData;
      P.decodeAudioData = function (ab, ok, no) {
        const u = ab && TAG.get(ab);
        if (!u) return _d.apply(this, arguments);
        let p = DEC.get(u);
        if (p) M.n.dec++;
        else { p = _d.call(this, ab); DEC.set(u, p); const dd = () => { if (DEC.get(u) === p) DEC.delete(u); }; p.then(dd, dd); }   // concurrent decodes only (some code gain-matches buffers in place)
        if (ok || no) return p.then(b => { if (ok) ok(b); return b; }, e => { if (no) no(e); });
        return p;
      };
    } catch (e) { fail('adedup', e); }
  }

  hookWords();
  setTimeout(() => { try { hookWords(); } catch (e) { fail('words', e); } }, 1000);
})();
