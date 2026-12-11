/* ==========================================================================
   PJ Game Studio — Monetization Interface Stub (Phase 1)
   Monetization is intentionally disabled across all games during Phase 1.
   Real ad SDK integrations are deferred to later phases.
   ========================================================================== */
(function (global) {
  'use strict';

  const Shared = (global.PJShared = global.PJShared || {});

  Shared.Monetization = {
    enabled: false,
    phase: 1,
    isAvailable: () => false,
    canInterstitial: () => false,
    canRewarded: () => false,
    async init() {
      return { ok: true, enabled: false, mode: 'phase1-disabled' };
    },
    showMidgame(_ctx, onDone) {
      if (typeof onDone === 'function') onDone();
    },
    showRewarded(_placement, _onReward, onUnavailable) {
      if (typeof onUnavailable === 'function') onUnavailable('disabled_in_phase_1');
      return false;
    }
  };
})(window);
