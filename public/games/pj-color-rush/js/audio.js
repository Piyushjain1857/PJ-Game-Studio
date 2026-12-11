/* ==========================================================================
   PJ Color Rush — Procedural Web Audio Engine + Optional Ambient Synth Loop
   Respects browser autoplay restrictions, user sound/music toggles,
   tab visibility changes, and ad-playback mute/restore requirements.
   ========================================================================== */
(function (global) {
  "use strict";

  const PJ = (global.PJColorRush = global.PJColorRush || {});

  let ctx = null;
  let masterGain = null;
  let musicGain = null;
  let adMuted = false;
  let tabHidden = false;
  let musicTimer = 0;
  let musicStep = 0;
  let inGameplayMusic = false;

  const ARP_NOTES = [
    261.63, 329.63, 392.0, 523.25, 392.0, 329.63, 293.66, 392.0,
  ];

  function ensureContext() {
    if (!ctx) {
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return false;
      try {
        ctx = new AC();
        masterGain = ctx.createGain();
        masterGain.gain.value = 1;
        masterGain.connect(ctx.destination);

        musicGain = ctx.createGain();
        musicGain.gain.value = 0.25;
        musicGain.connect(masterGain);
      } catch (_e) {
        ctx = null;
        return false;
      }
    }
    if (ctx && ctx.state === "suspended" && !adMuted && !tabHidden) {
      ctx.resume().catch(() => {});
    }
    updateMasterMute();
    return Boolean(ctx);
  }

  function updateMasterMute() {
    if (!ctx || !masterGain) return;
    const s = PJ.Save.get();
    const shouldMute =
      adMuted || tabHidden || (!s.settings.snd && !s.settings.music);
    const now = ctx.currentTime;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setTargetAtTime(shouldMute ? 0.0001 : 1, now, 0.02);
  }

  function setAdMute(muted) {
    adMuted = Boolean(muted);
    updateMasterMute();
    if (ctx) {
      if (adMuted && ctx.state === "running" && ctx.suspend) {
        ctx.suspend().catch(() => {});
      } else if (
        !adMuted &&
        !tabHidden &&
        ctx.state === "suspended" &&
        ctx.resume
      ) {
        ctx.resume().catch(() => {});
      }
    }
  }

  function setTabHidden(hidden) {
    tabHidden = Boolean(hidden);
    updateMasterMute();
    if (ctx) {
      if (tabHidden && ctx.state === "running" && ctx.suspend) {
        ctx.suspend().catch(() => {});
      } else if (
        !tabHidden &&
        !adMuted &&
        ctx.state === "suspended" &&
        ctx.resume
      ) {
        ctx.resume().catch(() => {});
      }
    }
  }

  function canPlaySfx() {
    const s = PJ.Save.get();
    return Boolean(
      ctx &&
      s.settings.snd &&
      !adMuted &&
      !tabHidden &&
      ctx.state === "running",
    );
  }

  function tone(freq, dur, type, vol, slideTo, delay, targetNode) {
    if (!ctx || adMuted || tabHidden) return;
    const now = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(Math.max(40, freq), now);
    if (slideTo && slideTo > 0) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
    }
    const peak = Math.max(0.002, vol || 0.1);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(targetNode || masterGain);
    osc.start(now);
    osc.stop(now + dur + 0.03);
  }

  function play(name, extra) {
    if (!canPlaySfx()) return;
    switch (name) {
      case "jump":
        tone(340, 0.11, "triangle", 0.11, 720);
        break;
      case "coin":
        tone(988, 0.08, "triangle", 0.13);
        tone(1319, 0.16, "triangle", 0.13, 0, 0.065);
        break;
      case "score":
        tone(620, 0.08, "sine", 0.09, 740);
        break;
      case "perfect": {
        const mult = Math.min(5, Math.max(1, extra || 1));
        const base = 523.25 * Math.pow(1.12246, mult - 1);
        tone(base, 0.12, "triangle", 0.12);
        tone(base * 1.25, 0.16, "sine", 0.1, 0, 0.05);
        tone(base * 1.5, 0.22, "triangle", 0.11, 0, 0.09);
        break;
      }
      case "shift":
        tone(440, 0.14, "sawtooth", 0.06, 1180);
        tone(880, 0.16, "sine", 0.1, 1320, 0.04);
        break;
      case "switch":
        tone(480, 0.16, "sine", 0.11, 1380);
        break;
      case "click":
        tone(480, 0.045, "triangle", 0.07, 560);
        break;
      case "buy":
        [523.25, 659.25, 783.99].forEach((f, i) =>
          tone(f, 0.13, "triangle", 0.12, 0, i * 0.06),
        );
        break;
      case "ach":
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
          tone(f, 0.16, "triangle", 0.13, 0, i * 0.085),
        );
        break;
      case "over":
        tone(300, 0.55, "sawtooth", 0.13, 52);
        tone(180, 0.48, "triangle", 0.1, 45, 0.06);
        break;
    }
  }

  function tickMusic() {
    const s = PJ.Save.get();
    if (
      !inGameplayMusic ||
      !ctx ||
      !s.settings.music ||
      adMuted ||
      tabHidden ||
      ctx.state !== "running"
    ) {
      return;
    }
    const f = ARP_NOTES[musicStep % ARP_NOTES.length];
    tone(f, 0.24, "sine", 0.045, 0, 0, musicGain);
    if (musicStep % 4 === 0) {
      tone(f * 0.25, 0.42, "triangle", 0.055, 0, 0, musicGain);
    }
    musicStep += 1;
  }

  function setMusicActive(active) {
    inGameplayMusic = Boolean(active);
    if (inGameplayMusic && !musicTimer) {
      musicTimer = global.setInterval(tickMusic, 280);
    } else if (!inGameplayMusic && musicTimer) {
      global.clearInterval(musicTimer);
      musicTimer = 0;
    }
  }

  function vibrate(ms) {
    const s = PJ.Save.get();
    if (!s.settings.vib || adMuted) return;
    if (global.navigator && typeof global.navigator.vibrate === "function") {
      try {
        global.navigator.vibrate(ms);
      } catch (_e) {
        // Ignore unsupported browsers
      }
    }
  }

  PJ.Audio = {
    init: ensureContext,
    play,
    vibrate,
    setAdMute,
    setTabHidden,
    setMusicActive,
    refreshMute: updateMasterMute,
    isAdMuted: () => adMuted,
  };
})(window);
