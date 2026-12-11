/* ==========================================================================
   PJ Color Rush — Centralized AdManager
   Handles SDK initialization, environment detection, availability,
   cooldown pacing, tutorial & first-run grace, duplicate request/reward locks,
   gameplay pause/resume, and audio mute/restore.
   ========================================================================== */
(function (global) {
  'use strict';

  const PJ = (global.PJColorRush = global.PJColorRush || {});

  const MIDGAME_COOLDOWN_MS = 60000;
  const FIRST_SESSION_GRACE_MS = 45000;
  const MIN_GAMES_BEFORE_MIDGAME = 3;

  let adapter = null;
  let initialized = false;
  let initPromise = null;
  let busy = false;
  let activeRequestNonce = 0;
  let lastMidgameAt = 0;
  let bootTimeMs = Date.now();
  let midgameGamesCounter = 0;
  let usedRewardNonces = new Set();

  function selectAdapter() {
    const cfg = global.PJ_PLATFORM_CONFIG || { platform: 'standalone' };
    const name = cfg.platform || 'standalone';
    const adapters = PJ.Adapters || {};
    return adapters[name] || adapters.standalone;
  }

  function setBlockerVisible(visible) {
    const el = document.getElementById('ad-blocker-overlay');
    if (el) el.hidden = !visible;
  }

  async function init() {
    if (initialized) return { ok: Boolean(adapter && adapter.ready), env: getEnvironment() };
    if (initPromise) return initPromise;

    adapter = selectAdapter();
    const cfg = global.PJ_PLATFORM_CONFIG || {};
    bootTimeMs = Date.now();

    initPromise = (async () => {
      if (!adapter) {
        initialized = true;
        return { ok: false, env: 'standalone' };
      }
      try {
        const res = await adapter.init(cfg);
        initialized = true;
        return res || { ok: false, env: adapter.env || 'standalone' };
      } catch (_e) {
        initialized = true;
        return { ok: false, env: 'error' };
      }
    })();

    return initPromise;
  }

  function getPlatformName() {
    return adapter ? adapter.name : 'standalone';
  }

  function getEnvironment() {
    return adapter ? adapter.env : 'standalone';
  }

  function hasAdblock() {
    return Boolean(adapter && adapter.adblock);
  }

  function canInterstitial() {
    return Boolean(initialized && !busy && adapter && adapter.canInterstitial());
  }

  function canRewarded() {
    return Boolean(initialized && !busy && adapter && adapter.canRewarded());
  }

  function canShowMidgameBreak(runScore) {
    if (!canInterstitial()) return false;
    const s = PJ.Save.get();
    // Never interrupt tutorial or brand-new players
    if (!s.tutorialDone) return false;
    if (s.games < MIN_GAMES_BEFORE_MIDGAME) return false;
    if (Date.now() - bootTimeMs < FIRST_SESSION_GRACE_MS) return false;
    if (Date.now() - lastMidgameAt < MIDGAME_COOLDOWN_MS) return false;
    // Never show midgame right after an instant 0-1 second death (< 2 points)
    if (typeof runScore === 'number' && runScore < 2) return false;
    return midgameGamesCounter >= 2;
  }

  function noteRunCompleted() {
    midgameGamesCounter += 1;
  }

  function runAd(type, placement, onComplete, onFail) {
    if (busy || !adapter) {
      if (onFail) onFail('ad_busy');
      return false;
    }

    const activeState = PJ.Game ? PJ.Game.getState() : 'menu';
    if (activeState === 'play' || activeState === 'ready' || activeState === 'dying') {
      // Never interrupt active gameplay
      if (onFail) onFail('gameplay_active');
      return false;
    }

    busy = true;
    const nonce = ++activeRequestNonce;
    let settled = false;
    setBlockerVisible(true);
    PJ.Audio.setAdMute(true);
    PJ.Analytics.trackAdRequest();

    const finish = (success, reason) => {
      if (settled || nonce !== activeRequestNonce) return;
      settled = true;
      busy = false;
      setBlockerVisible(false);
      PJ.Audio.setAdMute(false);

      if (type === 'midgame') {
        lastMidgameAt = Date.now();
        if (success) midgameGamesCounter = 0;
      }

      if (success) {
        if (type === 'rewarded') {
          if (usedRewardNonces.has(nonce)) return;
          usedRewardNonces.add(nonce);
        }
        PJ.Analytics.trackAdComplete(type === 'rewarded', placement);
        if (onComplete) onComplete();
      } else {
        PJ.Analytics.trackAdFail();
        if (onFail) onFail(reason || 'ad_failed');
      }
    };

    adapter.requestAd(type, {
      onStart() {
        PJ.Audio.setAdMute(true);
        if (PJ.Game && (PJ.Game.getState() === 'play' || PJ.Game.getState() === 'ready')) {
          PJ.Game.pause(false);
        }
      },
      onFinish() {
        finish(true);
      },
      onError(reason) {
        finish(false, reason);
      }
    });

    return true;
  }

  function showMidgame(runScore, next) {
    if (!canShowMidgameBreak(runScore)) {
      if (next) next();
      return;
    }
    runAd('midgame', 'midgame', next, next);
  }

  function showRewarded(placement, onRewardEarned, onUnavailable) {
    if (!canRewarded()) {
      if (onUnavailable) onUnavailable('rewarded_unavailable');
      return false;
    }
    return runAd('rewarded', placement, onRewardEarned, onUnavailable);
  }

  PJ.Ads = {
    init,
    isBusy: () => busy,
    getPlatformName,
    getEnvironment,
    hasAdblock,
    canInterstitial,
    canRewarded,
    noteRunCompleted,
    showMidgame,
    showRewarded,
    loadingStart: () => adapter && adapter.loadingStart && adapter.loadingStart(),
    loadingStop: () => adapter && adapter.loadingStop && adapter.loadingStop(),
    gameplayStart: () => adapter && adapter.gameplayStart && adapter.gameplayStart(),
    gameplayStop: () => adapter && adapter.gameplayStop && adapter.gameplayStop(),
    happytime: () => adapter && adapter.happytime && adapter.happytime(),
    syncDataSave: (k, v) => adapter && adapter.syncDataSave && adapter.syncDataSave(k, v)
  };
})(window);
