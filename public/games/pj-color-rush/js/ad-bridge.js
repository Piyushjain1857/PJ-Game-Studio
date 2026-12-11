/* ==========================================================================
   PJ Color Rush — Phase 1 Runtime & Monetization Guard Bridge
   Connects pause/stop-on-exit isolation while keeping monetization disabled.
   ========================================================================== */
(function (global) {
  "use strict";

  const PJ = (global.PJColorRush = global.PJColorRush || {});
  const Shared = global.PJShared || {};

  function bindRuntimeStop() {
    if (!Shared.Core || !Shared.Core.registerStopHandler) return;
    Shared.Core.registerStopHandler(() => {
      if (PJ.Game) {
        const st = PJ.Game.getState();
        if (st === "play" || st === "ready") {
          PJ.Game.pause(false);
        }
      }
      if (PJ.Audio) {
        PJ.Audio.setMusicActive(false);
        PJ.Audio.setTabHidden(true);
      }
    });
  }

  PJ.Ads = {
    async init() {
      bindRuntimeStop();
      if (Shared.SDK && Shared.SDK.notifyParentReady) {
        Shared.SDK.notifyParentReady("pj-color-rush");
      }
      if (Shared.Monetization && Shared.Monetization.init) {
        return Shared.Monetization.init();
      }
      return { ok: true, enabled: false, mode: "phase1-disabled" };
    },
    isBusy: () => false,
    getPlatformName: () => "phase1-standalone",
    getEnvironment: () => "standalone",
    hasAdblock: () => false,
    canInterstitial: () => false,
    canRewarded: () => false,
    noteRunCompleted: () => {},
    showMidgame: (_runScore, next) => {
      if (typeof next === "function") next();
    },
    showRewarded: (_placement, _onRewardEarned, onUnavailable) => {
      if (typeof onUnavailable === "function")
        onUnavailable("disabled_in_phase_1");
      return false;
    },
    loadingStart: () => {},
    loadingStop: () => {},
    gameplayStart: () => {},
    gameplayStop: () => {},
    happytime: () => {},
    syncDataSave: () => {},
  };
})(window);
