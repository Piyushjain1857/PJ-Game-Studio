/* ==========================================================================
   PJ Color Rush — GameMonetize HTML5 SDK Adapter
   Official docs: github.com/MonetizeGame/GameMonetize.com-SDK
   PENDING INTEGRATION REQUIREMENTS:
     1. Requires a valid GameMonetize `gameId` hash from the GM dashboard.
     2. Official GameMonetize JS docs reviewed expose `sdk.showBanner()` for
        midgame/interstitial breaks via SDK_GAME_PAUSE / SDK_GAME_START, with
        no verified separate rewarded-completion callback; therefore rewarded
        ad buttons remain hidden in GameMonetize builds rather than faking
        reward completion callbacks.
   ========================================================================== */
(function (global) {
  'use strict';

  const PJ = (global.PJColorRush = global.PJColorRush || {});
  PJ.Adapters = PJ.Adapters || {};

  let sdkReady = false;
  let pendingFinish = null;

  function isConfiguredGameId(id) {
    return typeof id === 'string' && id.trim().length >= 8 && !id.includes('YOUR_');
  }

  PJ.Adapters.gamemonetize = {
    name: 'gamemonetize',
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

      global.SDK_OPTIONS = {
        gameId: gameId,
        onEvent(a) {
          if (!a || !a.name) return;
          switch (a.name) {
            case 'SDK_READY':
              sdkReady = true;
              PJ.Adapters.gamemonetize.ready = true;
              PJ.Adapters.gamemonetize.env = 'gamemonetize';
              break;
            case 'SDK_GAME_PAUSE':
              if (pendingFinish && pendingFinish.onStart) pendingFinish.onStart();
              else PJ.Audio.setAdMute(true);
              break;
            case 'SDK_GAME_START':
              PJ.Audio.setAdMute(false);
              if (pendingFinish) {
                const cb = pendingFinish;
                pendingFinish = null;
                if (cb.onFinish) cb.onFinish();
              }
              break;
          }
        }
      };

      if (global.sdk && typeof global.sdk.showBanner === 'function') {
        sdkReady = true;
        this.ready = true;
        this.env = 'gamemonetize';
        return { ok: true, env: 'gamemonetize' };
      }

      await new Promise((resolve) => {
        const timer = global.setTimeout(resolve, 2500);
        const s = document.createElement('script');
        s.id = 'gamemonetize-sdk';
        s.async = true;
        s.src = 'https://api.gamemonetize.com/sdk.js';
        s.onload = () => {
          global.clearTimeout(timer);
          if (global.sdk) {
            sdkReady = true;
            this.ready = true;
            this.env = 'gamemonetize';
          }
          resolve();
        };
        s.onerror = () => {
          global.clearTimeout(timer);
          this.ready = false;
          this.env = 'unavailable';
          resolve();
        };
        document.head.appendChild(s);
      });

      return { ok: this.ready, env: this.env };
    },

    canInterstitial() {
      return Boolean(sdkReady && this.ready && global.sdk && typeof global.sdk.showBanner === 'function');
    },

    canRewarded() {
      // No verified rewarded-video completion callback in GM JS SDK documentation reviewed
      return false;
    },

    loadingStart() {},
    loadingStop() {},
    gameplayStart() {},
    gameplayStop() {},
    happytime() {},
    syncDataSave() {},

    requestAd(type, handlers) {
      if (type === 'rewarded' || !this.canInterstitial()) {
        if (handlers && handlers.onError) handlers.onError('gm_unavailable');
        return;
      }

      let settled = false;
      pendingFinish = {
        onStart() {
          if (handlers && handlers.onStart) handlers.onStart();
        },
        onFinish() {
          if (settled) return;
          settled = true;
          if (handlers && handlers.onFinish) handlers.onFinish();
        }
      };

      try {
        global.sdk.showBanner();
        // Safety release in case SDK_GAME_PAUSE/START doesn't fire when unfilled
        global.setTimeout(() => {
          if (!settled && pendingFinish) {
            settled = true;
            pendingFinish = null;
            if (handlers && handlers.onFinish) handlers.onFinish();
          }
        }, 1200);
      } catch (_e) {
        pendingFinish = null;
        if (!settled && handlers && handlers.onError) {
          settled = true;
          handlers.onError('gm_exception');
        }
      }
    }
  };
})(window);
