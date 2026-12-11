/* ==========================================================================
   PJ Color Rush — Non-Personal Local Telemetry & Lifecycle Analytics
   Tracks aggregate gameplay metrics without personal data or fake revenue.
   ========================================================================== */
(function (global) {
  "use strict";

  const PJ = (global.PJColorRush = global.PJColorRush || {});

  let sessionStartMs = 0;

  function startSession() {
    sessionStartMs = Date.now();
  }

  function recordRunEnd(run) {
    const s = PJ.Save.get();
    const st = s.stats;
    if (sessionStartMs > 0) {
      const elapsed = Math.min(
        3600000,
        Math.max(0, Date.now() - sessionStartMs),
      );
      st.totalSessionMs += elapsed;
      sessionStartMs = 0;
    }
    st.totalScore += Math.max(0, run.score || 0);
    st.obstaclesEncountered += Math.max(0, run.obstaclesEncountered || 0);
    st.obstaclesCleared += Math.max(0, run.obstaclesCleared || 0);
    st.perfectPasses += Math.max(0, run.perfects || 0);
    st.bestCombo = Math.max(st.bestCombo, run.maxCombo || 1);
    st.shiftsUsed += Math.max(0, run.shiftsUsed || 0);
    PJ.Save.save();
  }

  function trackAdRequest() {
    const s = PJ.Save.get();
    s.stats.adRequests += 1;
    PJ.Save.save();
  }

  function trackAdComplete(isRewarded, placement) {
    const s = PJ.Save.get();
    s.stats.adCompletions += 1;
    if (
      isRewarded &&
      placement &&
      Object.prototype.hasOwnProperty.call(s.stats.rewardedUses, placement)
    ) {
      s.stats.rewardedUses[placement] += 1;
    }
    PJ.Save.save();
  }

  function trackAdFail() {
    const s = PJ.Save.get();
    s.stats.adFailures += 1;
    PJ.Save.save();
  }

  function getSummary() {
    const s = PJ.Save.get();
    const st = s.stats;
    const games = Math.max(0, s.games);
    const avgScore = games > 0 ? (st.totalScore / games).toFixed(1) : "0.0";
    const avgSec = games > 0 ? Math.round(st.totalSessionMs / games / 1000) : 0;
    const clearRate =
      st.obstaclesEncountered > 0
        ? Math.min(
            100,
            Math.round((st.obstaclesCleared / st.obstaclesEncountered) * 100),
          )
        : 0;
    const totalRewarded = Object.values(st.rewardedUses).reduce(
      (a, b) => a + b,
      0,
    );
    return {
      games,
      highScore: s.hi,
      avgScore,
      avgSessionSec: avgSec,
      tutorialDone: s.tutorialDone,
      obstacleClearRate: clearRate,
      obstaclesCleared: st.obstaclesCleared,
      perfectPasses: st.perfectPasses,
      bestCombo: st.bestCombo,
      adRequests: st.adRequests,
      adCompletions: st.adCompletions,
      adFailures: st.adFailures,
      totalRewarded,
    };
  }

  PJ.Analytics = {
    startSession,
    recordRunEnd,
    trackAdRequest,
    trackAdComplete,
    trackAdFail,
    getSummary,
  };
})(window);
