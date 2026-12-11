/* ==========================================================================
   PJ Color Rush — GameDistribution HTML5 SDK Adapter
   Official docs: github.com/gamedistribution/GD-HTML5
   PENDING INTEGRATION REQUIREMENT:
     Requires a live GameDistribution Game ID assigned in the GD Developer
     Portal. Configure `window.PJ_PLATFORM_CONFIG.gameId` before submitting.
   ========================================================================== */
(function (global) {
  'use strict';

  const PJ = (global.PJColorRush = global.PJColorRush || {});
  PJ.Adapters = PJ.Adapters || {};

  let sdkReady = false;
  let activeHandlers = null;
  let rewardEarned = false;

  function isConfiguredGameId(id) {
    return typeof id === 'string' && id.trim().length >= 8 && !id.includes('YOUR_');
  }

  PJ.Adapters.gamedistribution = {
    name: 'gamedistribution',
    env: 'unconfigured',
    ready: false,
    adblock: false,

    async init(config) {
      const gameId = config && config.gameId ? config.gameId : '';
      if (!isConfiguredGameId(gameId)) {
        this.ready = false;
        this.env = 'pending_game_id';
        return { ok: false, env: 'pending_game_id' };
      }

      global.GD_OPTIONS = {
        gameId: gameId,
        debug: Boolean(config && config.debug),
        onEvent(event) {
          if (!event || !event.name) return;
          switch (event.name) {
            case 'SDK_READY':
              sdkReady = true;
              PJ.Adapters.gamedistribution.ready = true;
              PJ.Adapters.gamedistribution.env = 'gamedistribution';
              break;
            case 'SDK_GAME_PAUSE':
              if (activeHandlers && activeHandlers.onStart) activeHandlers.onStart();
              else PJ.Audio.setAdMute(true);
              break;
            case 'SDK_GAME_START':
              PJ.Audio.setAdMute(false);
              if (activeHandlers && activeHandlers.onResumeEvent) activeHandlers.onResumeEvent();
              break;
            case 'SDK_REWARDED_WATCH_COMPLETE':
              rewardEarned = true;
              break;
            case 'SDK_ERROR':
              sdkReady = false;
              PJ.Adapters.gamedistribution.ready = false;
              break;
          }
        }
      };

      // If main.min.js is already present or loaded via build index.html
      if (global.gdsdk && typeof global.gdsdk.showAd === 'function') {
        sdkReady = true;
        this.ready = true;
        this.env = 'gamedistribution';
        return { ok: true, env: 'gamedistribution' };
      }

      // Dynamically attach official GD SDK script only when valid gameId is provided
      await new Promise((resolve) => {
        const timer = global.setTimeout(resolve, 2500);
        const script = document.createElement('script');
        script.async = true;
        script.src = 'https://html5.api.gamedistribution.com/main.min.js';
        script.onload = () => {
          global.clearTimeout(timer);
          if (global.gdsdk) {
            sdkReady = true;
            this.ready = true;
            this.env = 'gamedistribution';
          }
          resolve();
        };
        script.onerror = () => {
          global.clearTimeout(timer);
          this.ready = false;
          this.env = 'unavailable';
          resolve();
        };
        document.head.appendChild(script);
      });

      return { ok: this.ready, env: this.env };
    },

    canInterstitial() {
      return Boolean(sdkReady && this.ready && global.gdsdk && typeof global.gdsdk.showAd === 'function');
    },

    canRewarded() {
      return this.canInterstitial();
    },

    loadingStart() {},
    loadingStop() {},
    gameplayStart() {},
    gameplayStop() {},
    happytime() {},
    syncDataSave() {},

    requestAd(type, handlers) {
      if (!this.canInterstitial()) {
        if (handlers && handlers.onError) handlers.onError('gd_unavailable');
        return;
      }

      rewardEarned = false;
      activeHandlers = handlers;
      let settled = false;

      const finishOnce = (ok, reason) => {
        if (settled) return;
        settled = true;
        activeHandlers = null;
        if (ok) {
          if (handlers && handlers.onFinish) handlers.onFinish();
        } else if (handlers && handlers.onError) {
          handlers.onError(reason || 'gd_ad_failed');
        }
      };

      try {
        const promise = type === 'rewarded' ? global.gdsdk.showAd('rewarded') : global.gdsdk.showAd();
        Promise.resolve(promise)
          .then(() => {
            if (type === 'rewarded') {
              finishOnce(rewardEarned, 'rewarded_not_completed');
            } else {
              finishOnce(true);
            }
          })
          .catch(() => finishOnce(false, 'gd_rejected'));
      } catch (_e) {
        finishOnce(false, 'gd_exception');
      }
    }
  };
})(window);
