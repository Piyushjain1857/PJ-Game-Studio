/* ==========================================================================
   PJ Color Rush — Standalone Browser Adapter
   Zero external ad networks; game remains 100% playable offline and online.
   ========================================================================== */
(function (global) {
  'use strict';

  const PJ = (global.PJColorRush = global.PJColorRush || {});
  PJ.Adapters = PJ.Adapters || {};

  PJ.Adapters.standalone = {
    name: 'standalone',
    env: 'standalone',
    ready: true,
    adblock: false,

    async init() {
      this.ready = true;
      return { ok: true, env: 'standalone' };
    },

    canInterstitial() {
      return false;
    },

    canRewarded() {
      return false;
    },

    loadingStart() {},
    loadingStop() {},
    gameplayStart() {},
    gameplayStop() {},
    happytime() {},
    syncDataSave() {},

    requestAd(_type, handlers) {
      if (handlers && handlers.onError) {
        handlers.onError('standalone_no_ads');
      }
    }
  };
})(window);
