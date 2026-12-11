/* ==========================================================================
   PJ Game Studio — Shared Web Audio Manager (Phase 1)
   Initializes cleanly after gesture and suspends reliably on exit or tab hide.
   ========================================================================== */
(function (global) {
  'use strict';

  const Shared = (global.PJShared = global.PJShared || {});
  let ctx = null;
  let muted = false;
  let enabled = true;

  function init() {
    if (!ctx) {
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return false;
      try {
        ctx = new AC();
      } catch (_err) {
        ctx = null;
        return false;
      }
    }
    if (ctx && ctx.state === 'suspended' && !muted && enabled && typeof ctx.resume === 'function') {
      ctx.resume().catch(() => {});
    }
    return Boolean(ctx);
  }

  function setEnabled(next) {
    enabled = Boolean(next);
    if (!enabled) suspend();
  }

  function suspend() {
    muted = true;
    if (ctx && ctx.state === 'running' && typeof ctx.suspend === 'function') {
      ctx.suspend().catch(() => {});
    }
  }

  function resume() {
    muted = false;
    if (enabled && ctx && ctx.state === 'suspended' && typeof ctx.resume === 'function') {
      ctx.resume().catch(() => {});
    }
  }

  function playTone(freq, durationSec, type, gainPeak) {
    if (!enabled || muted || !ctx || ctx.state !== 'running') return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(Math.max(40, freq || 440), now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak || 0.08, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + (durationSec || 0.12));
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + (durationSec || 0.12) + 0.02);
    } catch (_err) {
      // Ignore transient Web Audio scheduling errors
    }
  }

  Shared.Audio = {
    init,
    setEnabled,
    suspend,
    resume,
    playTone,
    isEnabled: () => enabled && !muted
  };
})(window);
