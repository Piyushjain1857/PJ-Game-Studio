/* ==========================================================================
   PJ Color Rush — Official CrazyGames HTML5 SDK v3 Adapter
   Verified against docs.crazygames.com/sdk/ (v3 API):
     - window.CrazyGames.SDK.init()
     - window.CrazyGames.SDK.environment ('crazygames' | 'local' | 'disabled')
     - window.CrazyGames.SDK.game.{loadingStart, loadingStop, gameplayStart, gameplayStop, happytime}
     - window.CrazyGames.SDK.ad.{hasAdblock, requestAd('midgame'|'rewarded', callbacks)}
     - window.CrazyGames.SDK.data.{getItem, setItem}
   ========================================================================== */
(function (global) {
  'use strict';

  const PJ = (global.PJColorRush = global.PJColorRush || {});
  PJ.Adapters = PJ.Adapters || {};

  function sdk() {
    return global.CrazyGames && global.CrazyGames.SDK ? global.CrazyGames.SDK : null;
  }

  PJ.Adapters.crazygames = {
    name: 'crazygames',
    env: 'unavailable',
    ready: false,
    adblock: false,
    dataDisabled: false,

    async init() {
      const s = sdk();
      if (!s || typeof s.init !== 'function') {
        this.ready = false;
        this.env = 'unavailable';
        return { ok: false, env: 'unavailable' };
      }

      try {
        await s.init();
        this.env = s.environment || 'disabled';
        if (this.env === 'disabled') {
          this.ready = false;
          return { ok: false, env: 'disabled' };
        }
        this.ready = true;

        if (s.ad && typeof s.ad.hasAdblock === 'function') {
          try {
            this.adblock = Boolean(await s.ad.hasAdblock());
          } catch (_adErr) {
            this.adblock = false;
          }
        }

        // Sync cloud progress if enabled in CrazyGames submission dashboard
        if (s.data && typeof s.data.getItem === 'function') {
          try {
            const cloudJson = s.data.getItem(PJ.Save.SAVE_KEY);
            if (cloudJson) PJ.Save.mergeCloudSave(cloudJson);
          } catch (_dataErr) {
            this.dataDisabled = true;
          }
        }

        return { ok: true, env: this.env, adblock: this.adblock };
      } catch (_err) {
        this.ready = false;
        this.env = 'error';
        return { ok: false, env: 'error' };
      }
    },

    canInterstitial() {
      const s = sdk();
      return Boolean(this.ready && !this.adblock && this.env !== 'disabled' && s && s.ad && typeof s.ad.requestAd === 'function');
    },

    canRewarded() {
      return this.canInterstitial();
    },

    loadingStart() {
      const s = sdk();
      try {
        if (s && s.game && typeof s.game.loadingStart === 'function') s.game.loadingStart();
      } catch (_e) {}
    },

    loadingStop() {
      const s = sdk();
      try {
        if (s && s.game && typeof s.game.loadingStop === 'function') s.game.loadingStop();
      } catch (_e) {}
    },

    gameplayStart() {
      const s = sdk();
      try {
        if (this.ready && s && s.game && typeof s.game.gameplayStart === 'function') s.game.gameplayStart();
      } catch (_e) {}
    },

    gameplayStop() {
      const s = sdk();
      try {
        if (this.ready && s && s.game && typeof s.game.gameplayStop === 'function') s.game.gameplayStop();
      } catch (_e) {}
    },

    happytime() {
      const s = sdk();
      try {
        if (this.ready && s && s.game && typeof s.game.happytime === 'function') s.game.happytime();
      } catch (_e) {}
    },

    syncDataSave(key, serializedValue) {
      const s = sdk();
      if (!this.ready || this.dataDisabled || !s || !s.data || typeof s.data.setItem !== 'function') return;
      try {
        s.data.setItem(key, serializedValue);
      } catch (_e) {
        this.dataDisabled = true;
      }
    },

    requestAd(type, handlers) {
      const s = sdk();
      if (!this.canInterstitial() || !s || !s.ad) {
        if (handlers && handlers.onError) handlers.onError('crazygames_unavailable');
        return;
      }

      const adKind = type === 'rewarded' ? 'rewarded' : 'midgame';
      let settled = false;
      try {
        s.ad.requestAd(adKind, {
          adStarted() {
            if (handlers && handlers.onStart) handlers.onStart();
          },
          adFinished() {
            if (settled) return;
            settled = true;
            if (handlers && handlers.onFinish) handlers.onFinish();
          },
          adError(error, errorData) {
            if (settled) return;
            settled = true;
            const reason = (errorData && errorData.reason) || error || 'ad_error';
            if (handlers && handlers.onError) handlers.onError(String(reason));
          }
        });
      } catch (_e) {
        if (!settled) {
          settled = true;
          if (handlers && handlers.onError) handlers.onError('ad_exception');
        }
      }
    }
  };
})(window);
