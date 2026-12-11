/* ==========================================================================
   PJ Game Studio — Platform & Embed Detection Interface (Phase 1)
   Strictly same-origin aware; never touches parent React internals.
   ========================================================================== */
(function (global) {
  'use strict';

  const Shared = (global.PJShared = global.PJShared || {});

  function isEmbedded() {
    try {
      return global.self !== global.top;
    } catch (_err) {
      return true;
    }
  }

  function notifyParentReady(slug) {
    if (!isEmbedded() || !global.parent || !global.location) return false;
    try {
      const targetOrigin = global.location.origin;
      if (!targetOrigin || targetOrigin === 'null') return false;
      global.parent.postMessage({ type: 'pjgs:ready', slug: String(slug || '') }, targetOrigin);
      return true;
    } catch (_err) {
      return false;
    }
  }

  Shared.SDK = {
    platform: 'phase1-standalone',
    isEmbedded,
    notifyParentReady
  };
})(window);
