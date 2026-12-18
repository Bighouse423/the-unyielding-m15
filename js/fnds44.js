// ===== fndS44a: Steam Achievements (100% feats), Steam Cloud Save Sync, Steam Deck Tuning, Single-Spot App ID =====
// Additive-only, zero per-frame desktop overhead, zero console errors in plain browser (no Steamworks bridge).
// Kill switches:
//   ?fndS44=0       disables all fndS44a hooks
//   ?fndS44ach=0    disables expanded Steam achievement wiring
//   ?fndS44cloud=0  disables Steam Cloud save sync hooks
//   ?fndS44deck=0   disables Steam Deck tuning hooks
// Test flag:
//   ?steamdeck=1    activates Steam Deck mode on any browser for verification
(function () {
  'use strict';

  // === SINGLE-SPOT STEAM APP ID CONFIGURATION ===
  // Replace 480 (Spacewar test App ID) with your real Steam App ID before shipping on Steam.
  // Can also be overridden at runtime via window.UNYIELDING_STEAM_APP_ID or the desktop bridge config.
  const DEFAULT_STEAM_APP_ID = 480;

  const Q = new URLSearchParams(location.search || '');
  const off = Q.get('fndS44') === '0';
  const K = {
    ach: !off && Q.get('fndS44ach') !== '0',
    cloud: !off && Q.get('fndS44cloud') !== '0',
    deck: !off && Q.get('fndS44deck') !== '0',
  };

  const errLog = [];
  const fail = (tag, e) => {
    try { errLog.push(tag + ': ' + (e && (e.message || e))); } catch (_) { }
  };

  // ---------- App ID slot ----------
  let configuredAppId = DEFAULT_STEAM_APP_ID;
  function getAppId() {
    try {
      const ov = Number(window.UNYIELDING_STEAM_APP_ID);
      if (Number.isInteger(ov) && ov > 0) return ov;
      const b = getBridge();
      const bid = Number(
        (b && b.appId) ||
        (b && typeof b.getAppId === 'function' && b.getAppId()) ||
        (b && typeof b.status === 'function' && b.status() && b.status().appId) ||
        0
      );
      if (Number.isInteger(bid) && bid > 0) return bid;
    } catch (_) { }
    return configuredAppId;
  }
  function setAppId(id) {
    const n = Number(id);
    if (!Number.isInteger(n) || n <= 0) return false;
    configuredAppId = n;
    return true;
  }

  // ---------- Unified Steamworks / Electron bridge adapter ----------
  function getBridge() {
    try {
      if (window.steamAPI && typeof window.steamAPI === 'object') return window.steamAPI;
      if (window.UNYIELDING_STEAM && typeof window.UNYIELDING_STEAM === 'object') return window.UNYIELDING_STEAM;
      if (window.M12DESKTOP && window.M12DESKTOP.steam && typeof window.M12DESKTOP.steam === 'object') return window.M12DESKTOP.steam;
    } catch (_) { }
    return null;
  }
  function getCloudBridge() {
    try {
      const b = getBridge();
      if (b && (typeof b.cloudWrite === 'function' || typeof b.writeFile === 'function' || typeof b.cloudRead === 'function' || typeof b.readFile === 'function')) {
        return b;
      }
      if (window.M12DESKTOP && window.M12DESKTOP.cloud && typeof window.M12DESKTOP.cloud === 'object') {
        return window.M12DESKTOP.cloud;
      }
    } catch (_) { }
    return null;
  }
  function bridgeActivate(apiName) {
    const b = getBridge();
    if (!b) return false;
    try {
      if (typeof b.activateAchievement === 'function') { b.activateAchievement(apiName); return true; }
      if (typeof b.activate === 'function') { b.activate(apiName); return true; }
      if (typeof b.unlockAchievement === 'function') { b.unlockAchievement(apiName); return true; }
    } catch (e) { fail('bridge-ach', e); }
    return false;
  }
  function bridgeCloudWrite(fileName, content) {
    const c = getCloudBridge();
    if (!c) return Promise.resolve(false);
    try {
      let res;
      if (typeof c.cloudWrite === 'function') res = c.cloudWrite(fileName, content);
      else if (typeof c.writeFile === 'function') res = c.writeFile(fileName, content);
      else if (typeof c.write === 'function') res = c.write(fileName, content);
      else return Promise.resolve(false);
      return Promise.resolve(res).then(v => v !== false);
    } catch (e) { fail('cloud-write', e); return Promise.resolve(false); }
  }
  function bridgeCloudRead(fileName) {
    const c = getCloudBridge();
    if (!c) return Promise.resolve(null);
    try {
      let res;
      if (typeof c.cloudRead === 'function') res = c.cloudRead(fileName);
      else if (typeof c.readFile === 'function') res = c.readFile(fileName);
      else if (typeof c.read === 'function') res = c.read(fileName);
      else return Promise.resolve(null);
      return Promise.resolve(res).then(v => (typeof v === 'string' && v.length ? v : null));
    } catch (e) { fail('cloud-read', e); return Promise.resolve(null); }
  }

  // ---------- 1) Full Steam Achievements Wiring ----------
  const achState = {
    map: Object.create(null),
    reverse: Object.create(null),
    activated: Object.create(null),
    backfilled: false,
    hooked: false,
  };

  function makeValidApiName(id) {
    const base = 'TU_' + String(id || '').toUpperCase().replace(/[^A-Z0-9_]/g, '_').replace(/_+/g, '_').replace(/^_+|_+$/g, '');
    return base.slice(0, 128) || 'TU_FEAT';
  }

  function syncAchievementMap() {
    if (!K.ach) return 0;
    let count = 0;
    try {
      const list = (window.ACH && Array.isArray(window.ACH.list)) ? window.ACH.list : [];
      const m12Map = (window.M12 && window.M12.STEAM && window.M12.STEAM.map) ? window.M12.STEAM.map : null;
      for (let i = 0; i < list.length; i++) {
        const a = list[i];
        if (!a || !a.id) continue;
        const id = String(a.id);
        let api = achState.map[id] || (m12Map && m12Map[id]);
        if (!api || !/^[A-Z0-9_]{1,128}$/.test(api)) {
          api = makeValidApiName(id);
        }
        // Guarantee uniqueness across all feat IDs
        if (achState.reverse[api] && achState.reverse[api] !== id) {
          let n = 2;
          while (achState.reverse[api + '_' + n] && achState.reverse[api + '_' + n] !== id) n++;
          api = (api + '_' + n).slice(0, 128);
        }
        achState.map[id] = api;
        achState.reverse[api] = id;
        if (m12Map && !m12Map[id]) m12Map[id] = api;
        count++;
      }
      if (window.M21B && window.M21B.n && m12Map) {
        window.M21B.n.feats = Object.keys(m12Map).length;
      }
    } catch (e) { fail('ach-map', e); }
    return count;
  }

  function activateFeat(id, reason) {
    if (!K.ach || !id) return false;
    syncAchievementMap();
    const api = achState.map[id] || makeValidApiName(id);
    achState.map[id] = api;
    if (achState.activated[api]) return true;
    // Only mark activated if a bridge actually exists (or keep track of pending if no bridge)
    const b = getBridge();
    if (!b) return false;
    const ok = bridgeActivate(api);
    if (ok) {
      achState.activated[api] = { id, api, reason: reason || 'unlock', t: Date.now() };
      try {
        if (window.M12 && window.M12.STEAM) {
          window.M12.STEAM.sent[api] = 1;
          if (window.M12.STEAM.log.indexOf(api) < 0) window.M12.STEAM.log.push(api);
        }
      } catch (_) { }
    }
    return ok;
  }

  function backfillAchievements() {
    if (!K.ach) return 0;
    syncAchievementMap();
    let fired = 0;
    try {
      const list = (window.ACH && Array.isArray(window.ACH.list)) ? window.ACH.list : [];
      const saved = (typeof SAVE !== 'undefined' && SAVE && SAVE.m9 && SAVE.m9.ach) ? SAVE.m9.ach : {};
      for (let i = 0; i < list.length; i++) {
        const a = list[i];
        if (!a || !a.id) continue;
        const has = !!(saved[a.id] || (window.ACH && typeof window.ACH.has === 'function' && window.ACH.has(a.id)));
        if (has) {
          if (activateFeat(a.id, 'backfill')) fired++;
        }
      }
      achState.backfilled = true;
    } catch (e) { fail('ach-backfill', e); }
    return fired;
  }

  function hookAchievements() {
    if (!K.ach) return;
    syncAchievementMap();
    try {
      if (window.ACH && typeof window.ACH.unlock === 'function' && !window.ACH._fndS44) {
        const _origUnlock = window.ACH.unlock;
        window.ACH.unlock = function (id) {
          const r = _origUnlock.apply(this, arguments);
          if (r) activateFeat(id, 'unlock');
          return r;
        };
        window.ACH._fndS44 = 1;
        achState.hooked = true;
      }
    } catch (e) { fail('ach-hook', e); }
  }

  function getAchievementManifest() {
    syncAchievementMap();
    const list = (window.ACH && Array.isArray(window.ACH.list)) ? window.ACH.list : [];
    const out = [];
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      if (!a || !a.id) continue;
      const id = String(a.id);
      out.push(Object.freeze({
        id: id,
        apiName: achState.map[id] || makeValidApiName(id),
        title: String(a.n || a.name || id),
        desc: String(a.d || a.desc || ''),
      }));
    }
    return Object.freeze(out);
  }

  function getAchievementStats() {
    syncAchievementMap();
    const list = (window.ACH && Array.isArray(window.ACH.list)) ? window.ACH.list : [];
    const m12Map = (window.M12 && window.M12.STEAM && window.M12.STEAM.map) ? window.M12.STEAM.map : {};
    let mapped = 0, unmapped = 0, unlocked = 0;
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      if (!a || !a.id) continue;
      if (achState.map[a.id] && m12Map[a.id]) mapped++; else unmapped++;
      try { if (window.ACH.has && window.ACH.has(a.id)) unlocked++; } catch (_) { }
    }
    return {
      total: list.length,
      mapped: mapped,
      unmapped: unmapped,
      unlocked: unlocked,
      activated: Object.keys(achState.activated).length,
      backfilled: achState.backfilled,
    };
  }

  // ---------- 2) Steam Cloud Save Sync Hooks ----------
  const cloudState = {
    hooked: false,
    writes: 0,
    reads: 0,
    appliedRemote: 0,
    skippedRemote: 0,
    lastWriteAt: 0,
    lastReadAt: 0,
    lastFile: '',
  };

  function isCloudIsolated() {
    try {
      const s = location.search || '';
      if (/[?&](profile|newsave|god|debug|stage|tryall|unlockall)=/i.test(s)) return true;
      if (window.M20IPUB && typeof window.M20IPUB.ns === 'string' && /^tub_fresh_/.test(window.M20IPUB.ns)) return true;
    } catch (_) { }
    return false;
  }

  function activeCloudFile() {
    let slot = 1;
    try { if (window.M12 && typeof window.M12.slot === 'function') slot = window.M12.slot() || 1; } catch (_) { }
    return slot > 1 ? ('unyielding_save_s' + slot + '.json') : 'unyielding_save.json';
  }

  function computeProgressScore(saveObj) {
    if (!saveObj || typeof saveObj !== 'object') return 0;
    const stats = saveObj.stats || {};
    const best = saveObj.best || {};
    const achN = (saveObj.m9 && saveObj.m9.ach && typeof saveObj.m9.ach === 'object') ? Object.keys(saveObj.m9.ach).length : 0;
    const unlN = (saveObj.unl && typeof saveObj.unl === 'object') ? Object.keys(saveObj.unl).filter(k => saveObj.unl[k]).length : 0;
    const wins = Number(stats.wins) || 0;
    const bestStage = Number(best.stage) || 0;
    const runs = Number(stats.runs) || 0;
    const shards = Number(saveObj.shards) || 0;
    return (wins * 10000) + (bestStage * 1000) + (achN * 100) + (unlN * 50) + (runs * 10) + shards;
  }

  function buildCloudEnvelope() {
    let saveObj = null;
    try {
      const raw = localStorage.getItem('tu_save');
      if (raw) saveObj = JSON.parse(raw);
    } catch (_) { }
    if (!saveObj && typeof SAVE !== 'undefined' && SAVE) saveObj = SAVE;
    let best = '';
    try { best = localStorage.getItem('tu_best') || ''; } catch (_) { }
    let metaT = 0;
    try {
      const meta = JSON.parse(localStorage.getItem('tu_save.meta') || 'null');
      if (meta && Number(meta.t) > 0) metaT = Number(meta.t);
    } catch (_) { }
    const updatedAt = metaT || Date.now();
    return {
      format: 1,
      appId: getAppId(),
      updatedAt: updatedAt,
      slot: (window.M12 && typeof window.M12.slot === 'function') ? (window.M12.slot() || 1) : 1,
      progressScore: computeProgressScore(saveObj),
      save: saveObj,
      best: best,
    };
  }

  function shouldApplyRemote(localEnv, remoteEnv) {
    if (!remoteEnv || typeof remoteEnv !== 'object' || !remoteEnv.save || typeof remoteEnv.save !== 'object') return false;
    const localHas = !!(localEnv && localEnv.save && typeof localEnv.save === 'object');
    if (!localHas) return true;
    const lScore = computeProgressScore(localEnv.save);
    const rScore = computeProgressScore(remoteEnv.save);
    const lTime = Number(localEnv.updatedAt) || 0;
    const rTime = Number(remoteEnv.updatedAt) || 0;
    // Never clobber strictly higher local progress
    if (lScore > rScore) return false;
    if (rScore > lScore) return true;
    // Equal progress: strictly newer timestamp wins
    return rTime > lTime;
  }

  function syncCloudNow() {
    if (!K.cloud || isCloudIsolated() || !getCloudBridge()) return Promise.resolve(false);
    const file = activeCloudFile();
    const env = buildCloudEnvelope();
    if (!env.save) return Promise.resolve(false);
    env.updatedAt = Date.now();
    cloudState.lastFile = file;
    return bridgeCloudWrite(file, JSON.stringify(env)).then(ok => {
      if (ok) { cloudState.writes++; cloudState.lastWriteAt = env.updatedAt; }
      return ok;
    });
  }

  function pullCloudNow() {
    if (!K.cloud || isCloudIsolated() || !getCloudBridge()) return Promise.resolve({ applied: false, reason: 'inactive' });
    const file = activeCloudFile();
    cloudState.lastFile = file;
    return bridgeCloudRead(file).then(raw => {
      cloudState.reads++;
      cloudState.lastReadAt = Date.now();
      if (!raw) return { applied: false, reason: 'empty' };
      let remoteEnv = null;
      try {
        const parsed = JSON.parse(raw);
        // Accept either our envelope or a raw SAVE object
        if (parsed && parsed.format === 1 && parsed.save) remoteEnv = parsed;
        else if (parsed && typeof parsed === 'object' && (parsed.stats || parsed.best || parsed.shards != null)) {
          remoteEnv = { format: 1, updatedAt: Number(parsed.updatedAt) || 0, progressScore: computeProgressScore(parsed), save: parsed, best: String((parsed.best && parsed.best.stage) || '') };
        }
      } catch (e) { fail('cloud-parse', e); return { applied: false, reason: 'corrupt' }; }
      const localEnv = buildCloudEnvelope();
      if (!shouldApplyRemote(localEnv, remoteEnv)) {
        cloudState.skippedRemote++;
        return { applied: false, reason: 'local-newer-or-higher' };
      }
      try {
        localStorage.setItem('tu_save', JSON.stringify(remoteEnv.save));
        if (remoteEnv.best) localStorage.setItem('tu_best', String(remoteEnv.best));
        localStorage.setItem('tu_save.meta', JSON.stringify({ v: 2, build: (typeof BUILD !== 'undefined' ? BUILD : 'fndS44a'), t: remoteEnv.updatedAt || Date.now(), fromCloud: 1 }));
        if (typeof SAVE !== 'undefined' && SAVE && typeof Object.assign === 'function') {
          Object.assign(SAVE, remoteEnv.save);
        }
        cloudState.appliedRemote++;
        // Backfill any newly merged achievements to Steam
        if (K.ach) backfillAchievements();
        return { applied: true, reason: 'remote-won' };
      } catch (e) { fail('cloud-apply', e); return { applied: false, reason: 'apply-err' }; }
    });
  }

  function hookCloudSave() {
    if (!K.cloud) return;
    if (typeof writeSave === 'function' && !writeSave._fndS44) {
      const _origWrite = writeSave;
      writeSave = function () {
        const r = _origWrite.apply(this, arguments);
        try {
          if (!isCloudIsolated() && getCloudBridge()) syncCloudNow();
        } catch (e) { fail('cloud-hook', e); }
        return r;
      };
      writeSave._fndS44 = 1;
      cloudState.hooked = true;
    }
  }

  // ---------- 3) Steam Deck & Controller Tuning ----------
  const deckState = {
    detected: false,
    applied: false,
    viewportW: 0,
    viewportH: 0,
    canvasCssW: 0,
    canvasCssH: 0,
    triggerThreshold: { press: 0.12, release: 0.06 },
  };

  function detectSteamDeck() {
    if (!K.deck) return false;
    try {
      if (Q.get('steamdeck') === '1') return true;
      if (/SteamDeck|SteamOS/i.test(navigator.userAgent || '')) return true;
      const b = getBridge();
      if (b) {
        if (typeof b.isSteamDeck === 'function' && b.isSteamDeck()) return true;
        if (typeof b.isDeck === 'function' && b.isDeck()) return true;
        if (typeof b.status === 'function') {
          const st = b.status();
          if (st && (st.deck || st.isSteamDeck)) return true;
        }
      }
    } catch (_) { }
    return false;
  }

  function applyDeckLetterbox() {
    try {
      const vw = window.innerWidth || 1280;
      const vh = window.innerHeight || 800;
      deckState.viewportW = vw;
      deckState.viewportH = vh;
      const cv = document.querySelector('canvas');
      if (!cv) return;
      // Target exact 16:9 aspect ratio cleanly letterboxed inside 1280x800 (or any aspect)
      const aspect = 16 / 9;
      let w = vw, h = Math.round(vw / aspect);
      if (h > vh) { h = vh; w = Math.round(vh * aspect); }
      cv.style.width = w + 'px';
      cv.style.height = h + 'px';
      cv.style.display = 'block';
      cv.style.margin = 'auto';
      deckState.canvasCssW = w;
      deckState.canvasCssH = h;
      if (document.documentElement) {
        document.documentElement.style.background = '#000';
        document.documentElement.style.overflow = 'hidden';
      }
      if (document.body) {
        document.body.style.background = '#000';
        document.body.style.margin = '0';
        document.body.style.minHeight = '100vh';
        document.body.style.display = 'flex';
        document.body.style.alignItems = 'center';
        document.body.style.justifyContent = 'center';
        document.body.style.overflow = 'hidden';
      }
    } catch (e) { fail('deck-layout', e); }
  }

  function applyDeckTuning() {
    if (!K.deck || deckState.applied) return false;
    deckState.detected = detectSteamDeck();
    if (!deckState.detected) return false;
    try {
      // 1) 1280x800 letterbox guard (resize-driven only, zero per-frame cost)
      applyDeckLetterbox();
      addEventListener('resize', applyDeckLetterbox);

      // 2) Sensible Deck analog stick deadzone & trigger tuning (only if user hasn't customized)
      if (typeof PADCFG !== 'undefined' && PADCFG) {
        if (PADCFG.ldz == null) PADCFG.ldz = 0.15;
        if (PADCFG.rdz == null) PADCFG.rdz = 0.13;
      }
      deckState.triggerThreshold = { press: 0.10, release: 0.05 };

      // 3) Controller-friendly focus / pause handling
      if (typeof G !== 'undefined' && G) {
        G.inputMode = 'pad';
      }
      addEventListener('blur', () => {
        try {
          if (typeof G !== 'undefined' && G.state === 'play' && !G.paused && window.RUN && window.RUN.on && !window.RUN.hub) {
            G.paused = true; G.pmSel = 0; G.pmPage = null;
          }
        } catch (_) { }
      });
      addEventListener('focus', () => {
        try { if (window.SFX && window.SFX.ctx && window.SFX.ctx.state === 'suspended') window.SFX.ctx.resume(); } catch (_) { }
      });

      // 4) Stable 60 Hz frame pacing via m21a's existing cap (no extra rAF wrapper)
      if (window.OPT && window.OPT.S) {
        if (!window.OPT.S.m21fps || window.OPT.S.m21fps === 30) window.OPT.S.m21fps = 60;
        window.OPT.S.m21vsync = true;
        window.OPT.S.m21disp = 'fullscreen';
      }
      if (window.M21A) window.M21A.deck = true;
      deckState.applied = true;
      return true;
    } catch (e) { fail('deck-apply', e); return false; }
  }

  // ---------- Public API ----------
  const API = window.FND_S44_STEAM = {
    version: 'fndS44a',
    on: !off,
    k: K,
    err: errLog,
    DEFAULT_STEAM_APP_ID: DEFAULT_STEAM_APP_ID,
    getAppId: getAppId,
    setAppId: setAppId,
    isTestAppId: () => getAppId() === 480,
    hasBridge: () => !!getBridge(),
    hasCloudBridge: () => !!getCloudBridge(),
    isCloudIsolated: isCloudIsolated,
    getAchievementManifest: getAchievementManifest,
    getAchievementStats: getAchievementStats,
    syncAchievementMap: syncAchievementMap,
    backfillAchievements: backfillAchievements,
    activateFeat: activateFeat,
    syncCloudNow: syncCloudNow,
    pullCloudNow: pullCloudNow,
    shouldApplyRemote: shouldApplyRemote,
    computeProgressScore: computeProgressScore,
    isSteamDeck: () => deckState.detected || detectSteamDeck(),
    applyDeckTuning: applyDeckTuning,
    getStatus: () => ({
      version: 'fndS44a',
      on: !off,
      k: Object.assign({}, K),
      appId: getAppId(),
      isTestAppId: getAppId() === 480,
      hasBridge: !!getBridge(),
      hasCloudBridge: !!getCloudBridge(),
      cloudIsolated: isCloudIsolated(),
      ach: getAchievementStats(),
      cloud: Object.assign({}, cloudState),
      deck: Object.assign({}, deckState),
      err: errLog.slice(),
    }),
  };

  if (off) return;

  // ---------- Boot wiring ----------
  function boot() {
    if (K.ach) hookAchievements();
    if (K.cloud) hookCloudSave();
    if (K.deck) applyDeckTuning();
  }

  boot();
  setTimeout(boot, 0);
  setTimeout(() => {
    boot();
    if (K.ach) {
      syncAchievementMap();
      if (getBridge()) backfillAchievements();
    }
    if (K.cloud && !isCloudIsolated() && getCloudBridge()) {
      pullCloudNow();
    }
  }, 1600);
})();
