/* ==========================================================================
   PJ Game Studio — Core Runtime, Lifecycle Stop & Origin Validation (Phase 1)
   Ensures clean gameplay/audio shutdown when leaving an embedded game page.
   ========================================================================== */
(function (global) {
  'use strict';

  const Shared = (global.PJShared = global.PJShared || {});
  const stopHandlers = [];
  let listenersBound = false;

  function isTrustedSameOrigin(event) {
    try {
      if ('Origin' in globalThis) {
        const selfOrigin = globalThis.Origin.from(globalThis);
        let msgOrigin;
        try {
          msgOrigin = globalThis.Origin.from(event);
        } catch (_err) {
          msgOrigin = globalThis.Origin.from(event.origin);
        }
        return !msgOrigin.opaque && msgOrigin.isSameOrigin(selfOrigin);
      }
      const selfUrl = new URL(global.location.href);
      const evtUrl = new URL(event.origin);
      return evtUrl.origin !== 'null' && evtUrl.origin === selfUrl.origin;
    } catch (_err) {
      return false;
    }
  }

  function invokeStop() {
    if (Shared.Audio && Shared.Audio.suspend) {
      Shared.Audio.suspend();
    }
    stopHandlers.forEach((fn) => {
      try {
        fn();
      } catch (_err) {
        // Keep tearing down remaining handlers safely
      }
    });
  }

  function registerStopHandler(fn) {
    if (typeof fn === 'function') {
      stopHandlers.push(fn);
    }
    if (!listenersBound && global.addEventListener && global.document) {
      listenersBound = true;
      global.addEventListener('message', (event) => {
        if (!isTrustedSameOrigin(event)) return;
        if (event.data && event.data.type === 'pjgs:stop') {
          invokeStop();
        }
      });
      global.addEventListener('pagehide', invokeStop);
      global.document.addEventListener('visibilitychange', () => {
        if (global.document.hidden) {
          invokeStop();
        }
      });
    }
  }

  function supportsFullscreen() {
    const doc = global.document;
    return Boolean(doc && (doc.fullscreenEnabled || doc.webkitFullscreenEnabled));
  }

  async function toggleFullscreen(el) {
    const doc = global.document;
    if (!doc) return false;
    const target = el || doc.documentElement;
    if (!target) return false;
    try {
      if (doc.fullscreenElement || doc.webkitFullscreenElement) {
        if (doc.exitFullscreen) await doc.exitFullscreen();
        else if (doc.webkitExitFullscreen) doc.webkitExitFullscreen();
        return false;
      }
      if (target.requestFullscreen) await target.requestFullscreen();
      else if (target.webkitRequestFullscreen) target.webkitRequestFullscreen();
      return true;
    } catch (_err) {
      return false;
    }
  }

  Shared.Core = {
    isTrustedSameOrigin,
    registerStopHandler,
    stopAll: invokeStop,
    supportsFullscreen,
    toggleFullscreen
  };
})(window);
