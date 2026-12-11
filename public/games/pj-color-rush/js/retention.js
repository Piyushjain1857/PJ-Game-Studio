/* ==========================================================================
   PJ Color Rush — Retention System: 7-Day Rewards, Daily & Weekly Missions,
   XP Level Progression & 14 Achievement Milestones
   ========================================================================== */
(function (global) {
  "use strict";

  const PJ = (global.PJColorRush = global.PJColorRush || {});

  function hashString(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function daysBetween(dayStrA, dayStrB) {
    if (!dayStrA || !dayStrB) return 999;
    const a = new Date(dayStrA + "T00:00:00Z");
    const b = new Date(dayStrB + "T00:00:00Z");
    if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return 999;
    return Math.round((b.getTime() - a.getTime()) / 86400000);
  }

  function pickDeterministic(pool, count, seedStr) {
    const copy = pool.slice();
    let seed = hashString(seedStr);
    const out = [];
    while (out.length < count && copy.length > 0) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const idx = seed % copy.length;
      out.push(copy.splice(idx, 1)[0]);
    }
    return out;
  }

  function ensureMissions() {
    const s = PJ.Save.get();
    const today = PJ.Save.todayKey();
    const week = PJ.Save.weekKey();
    let changed = false;

    if (
      s.missions.dayKey !== today ||
      !Array.isArray(s.missions.items) ||
      s.missions.items.length !== 3
    ) {
      const picked = pickDeterministic(
        PJ.CONST.DAILY_MISSION_POOL,
        3,
        "daily-" + today,
      );
      s.missions.dayKey = today;
      s.missions.items = picked.map((tpl) => ({
        id: tpl.id,
        progress: 0,
        claimed: false,
      }));
      changed = true;
    }

    if (s.missions.weekKey !== week || !s.missions.weekly) {
      const pickedW = pickDeterministic(
        PJ.CONST.WEEKLY_CHALLENGE_POOL,
        1,
        "weekly-" + week,
      )[0];
      s.missions.weekKey = week;
      s.missions.weekly = { id: pickedW.id, progress: 0, claimed: false };
      changed = true;
    }

    if (changed) PJ.Save.save();
  }

  function getMissionTemplates() {
    ensureMissions();
    const s = PJ.Save.get();
    const dailyMap = new Map(PJ.CONST.DAILY_MISSION_POOL.map((m) => [m.id, m]));
    const weeklyMap = new Map(
      PJ.CONST.WEEKLY_CHALLENGE_POOL.map((m) => [m.id, m]),
    );

    const daily = s.missions.items
      .map((stateItem, idx) => {
        const tpl = dailyMap.get(stateItem.id);
        if (!tpl) return null;
        return {
          index: idx,
          tpl,
          progress: Math.min(tpl.target, stateItem.progress),
          target: tpl.target,
          complete: stateItem.progress >= tpl.target,
          claimed: stateItem.claimed,
        };
      })
      .filter(Boolean);

    const wState = s.missions.weekly;
    const wTpl = wState ? weeklyMap.get(wState.id) : null;
    const weekly =
      wState && wTpl
        ? {
            tpl: wTpl,
            progress: Math.min(wTpl.target, wState.progress),
            target: wTpl.target,
            complete: wState.progress >= wTpl.target,
            claimed: wState.claimed,
          }
        : null;

    return { daily, weekly };
  }

  function addXp(amount, silent) {
    if (!amount || amount <= 0) return false;
    const s = PJ.Save.get();
    s.xp += Math.floor(amount);
    let leveledUp = false;
    while (s.xp >= PJ.CONST.xpForLevel(s.level)) {
      s.xp -= PJ.CONST.xpForLevel(s.level);
      s.level += 1;
      const bonusCoins = 25 * s.level;
      s.coins += bonusCoins;
      s.tc += bonusCoins;
      leveledUp = true;
      if (!silent && PJ.UI && PJ.UI.toast) {
        PJ.UI.toast(
          "Level " +
            s.level +
            " (" +
            PJ.CONST.rankForLevel(s.level) +
            ")! +" +
            bonusCoins +
            " coins",
        );
        PJ.Audio.play("ach");
      }
    }
    return leveledUp;
  }

  function recordProgress(metric, value, isMaxMetric) {
    ensureMissions();
    const s = PJ.Save.get();
    const allMissions = [];
    const dailyMap = new Map(PJ.CONST.DAILY_MISSION_POOL.map((m) => [m.id, m]));
    const weeklyMap = new Map(
      PJ.CONST.WEEKLY_CHALLENGE_POOL.map((m) => [m.id, m]),
    );

    s.missions.items.forEach((item) => {
      const tpl = dailyMap.get(item.id);
      if (tpl && tpl.metric === metric) allMissions.push({ item, tpl });
    });
    if (s.missions.weekly) {
      const wTpl = weeklyMap.get(s.missions.weekly.id);
      if (wTpl && wTpl.metric === metric)
        allMissions.push({ item: s.missions.weekly, tpl: wTpl });
    }

    let updated = false;
    for (let i = 0; i < allMissions.length; i++) {
      const { item, tpl } = allMissions[i];
      if (item.claimed) continue;
      const prev = item.progress;
      const next = isMaxMetric ? Math.max(prev, value) : prev + value;
      if (next !== prev) {
        item.progress = Math.min(tpl.target, next);
        updated = true;
        if (
          prev < tpl.target &&
          item.progress >= tpl.target &&
          PJ.UI &&
          PJ.UI.toast
        ) {
          PJ.UI.toast(
            "Mission Complete: " + tpl.title + "! Claim reward in Missions",
          );
          PJ.Audio.play("ach");
        }
      }
    }
    if (updated) PJ.Save.save();
  }

  function claimDailyMission(index) {
    ensureMissions();
    const s = PJ.Save.get();
    const item = s.missions.items[index];
    if (!item || item.claimed) return null;
    const tpl = PJ.CONST.DAILY_MISSION_POOL.find((m) => m.id === item.id);
    if (!tpl || item.progress < tpl.target) return null;

    item.claimed = true;
    s.coins += tpl.rewardCoins;
    s.tc += tpl.rewardCoins;
    addXp(tpl.rewardXp, false);
    checkAchievements({ score: 0, obstacles: 0, maxCombo: 1 });
    PJ.Save.save();
    PJ.Audio.play("buy");
    return tpl;
  }

  function claimWeeklyChallenge() {
    ensureMissions();
    const s = PJ.Save.get();
    const item = s.missions.weekly;
    if (!item || item.claimed) return null;
    const tpl = PJ.CONST.WEEKLY_CHALLENGE_POOL.find((m) => m.id === item.id);
    if (!tpl || item.progress < tpl.target) return null;

    item.claimed = true;
    s.coins += tpl.rewardCoins;
    s.tc += tpl.rewardCoins;
    addXp(tpl.rewardXp, false);
    checkAchievements({ score: 0, obstacles: 0, maxCombo: 1 });
    PJ.Save.save();
    PJ.Audio.play("ach");
    return tpl;
  }

  function getDailyRewardState() {
    const s = PJ.Save.get();
    const today = PJ.Save.todayKey();
    const last = s.daily.lastClaimDay;
    const diff = daysBetween(last, today);
    const claimedToday = last === today;

    let currentStreak = s.daily.streak;
    if (!claimedToday && diff > 1 && last !== "") {
      currentStreak = 0; // Streak expired after missing a day
    }

    const activeDayIndex = claimedToday
      ? Math.max(0, (currentStreak - 1) % 7)
      : currentStreak % 7;

    const canClaimToday = !claimedToday;
    const canAdBonusToday = claimedToday && s.daily.bonusClaimedDay !== today;

    return {
      today,
      claimedToday,
      canClaimToday,
      canAdBonusToday,
      activeDayIndex,
      streak: claimedToday ? currentStreak : currentStreak + 1,
      rewards: PJ.CONST.DAILY_REWARDS,
    };
  }

  function claimDailyReward() {
    const st = getDailyRewardState();
    if (!st.canClaimToday) return null;
    const s = PJ.Save.get();
    const reward = PJ.CONST.DAILY_REWARDS[st.activeDayIndex];
    s.daily.lastClaimDay = st.today;
    s.daily.streak = st.activeDayIndex + 1;
    s.daily.bestStreak = Math.max(s.daily.bestStreak, s.daily.streak);
    s.coins += reward.coins;
    s.tc += reward.coins;
    addXp(reward.xp, false);
    checkAchievements({ score: 0, obstacles: 0, maxCombo: 1 });
    PJ.Save.save();
    PJ.Audio.play("ach");
    return reward;
  }

  function claimDailyAdBonus() {
    const st = getDailyRewardState();
    if (!st.canAdBonusToday) return null;
    const s = PJ.Save.get();
    const reward = PJ.CONST.DAILY_REWARDS[st.activeDayIndex];
    s.daily.bonusClaimedDay = st.today;
    s.coins += reward.coins;
    s.tc += reward.coins;
    addXp(Math.round(reward.xp * 0.5), false);
    checkAchievements({ score: 0, obstacles: 0, maxCombo: 1 });
    PJ.Save.save();
    PJ.Audio.play("ach");
    return reward;
  }

  function checkAchievements(runSnapshot) {
    const s = PJ.Save.get();
    const snap = runSnapshot || { score: 0, obstacles: 0, maxCombo: 1 };
    const newlyUnlocked = [];
    for (let i = 0; i < PJ.CONST.ACHIEVEMENTS.length; i++) {
      const a = PJ.CONST.ACHIEVEMENTS[i];
      if (!s.ach[a.id] && a.check(s, snap)) {
        s.ach[a.id] = 1;
        s.coins += a.reward;
        s.tc += a.reward;
        addXp(100, true);
        newlyUnlocked.push(a);
      }
    }
    if (newlyUnlocked.length > 0) {
      PJ.Save.save();
      const first = newlyUnlocked[0];
      if (PJ.UI && PJ.UI.toast) {
        PJ.UI.toast(
          "Achievement: " + first.name + " (+" + first.reward + " coins)",
        );
      }
      PJ.Audio.play("ach");
    }
    return newlyUnlocked;
  }

  function hasUnclaimedBadges() {
    const d = getDailyRewardState();
    const m = getMissionTemplates();
    const missionReady =
      m.daily.some((item) => item.complete && !item.claimed) ||
      (m.weekly && m.weekly.complete && !m.weekly.claimed);
    return {
      daily: d.canClaimToday,
      missions: missionReady,
    };
  }

  PJ.Retention = {
    ensureMissions,
    getMissionTemplates,
    addXp,
    recordProgress,
    claimDailyMission,
    claimWeeklyChallenge,
    getDailyRewardState,
    claimDailyReward,
    claimDailyAdBonus,
    checkAchievements,
    hasUnclaimedBadges,
  };
})(window);
