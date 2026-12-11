/* ==========================================================================
   PJ Color Rush — Versioned Save System (v2) with v1 Migration & Validation
   Handles corrupted-save recovery, schema validation, and optional portal data sync.
   ========================================================================== */
(function (global) {
  "use strict";

  const PJ = (global.PJColorRush = global.PJColorRush || {});

  const SAVE_KEY = "pjcolorrush.save.v2";
  const LEGACY_V1_KEY = "pjcolorrush.v1";
  const SCHEMA_VERSION = 2;

  function todayKey(d) {
    const dt = d || new Date();
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, "0");
    const day = String(dt.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + day;
  }

  function weekKey(d) {
    const dt = d ? new Date(d.getTime()) : new Date();
    dt.setHours(0, 0, 0, 0);
    dt.setDate(dt.getDate() + 3 - ((dt.getDay() + 6) % 7));
    const week1 = new Date(dt.getFullYear(), 0, 4);
    const weekNo =
      1 +
      Math.round(
        ((dt.getTime() - week1.getTime()) / 86400000 -
          3 +
          ((week1.getDay() + 6) % 7)) /
          7,
      );
    return dt.getFullYear() + "-W" + String(weekNo).padStart(2, "0");
  }

  function defaultState() {
    return {
      v: SCHEMA_VERSION,
      hi: 0,
      coins: 0,
      tc: 0,
      games: 0,
      owned: ["classic"],
      skin: "classic",
      level: 1,
      xp: 0,
      tutorialDone: false,
      settings: {
        snd: true,
        music: true,
        vib: true,
        low: false,
        symbols: true,
      },
      ach: {},
      daily: {
        streak: 0,
        bestStreak: 0,
        lastClaimDay: "",
        bonusClaimedDay: "",
      },
      missions: {
        dayKey: "",
        items: [],
        weekKey: "",
        weekly: null,
      },
      stats: {
        totalSessionMs: 0,
        totalScore: 0,
        obstaclesEncountered: 0,
        obstaclesCleared: 0,
        perfectPasses: 0,
        bestCombo: 1,
        shiftsUsed: 0,
        adRequests: 0,
        adCompletions: 0,
        adFailures: 0,
        rewardedUses: {
          revive: 0,
          doubleCoins: 0,
          dailyBonus: 0,
          trialSkin: 0,
        },
      },
    };
  }

  function num(v, fallback, min) {
    const n = typeof v === "number" && Number.isFinite(v) ? v : fallback;
    return min !== undefined ? Math.max(min, n) : n;
  }

  function sanitize(raw) {
    const d = defaultState();
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return d;

    const validSkinIds = new Set(PJ.CONST.SKINS.map((s) => s.id));
    d.hi = Math.floor(num(raw.hi, 0, 0));
    d.coins = Math.floor(num(raw.coins, 0, 0));
    d.tc = Math.floor(num(raw.tc, 0, 0));
    d.games = Math.floor(num(raw.games, 0, 0));
    d.level = Math.floor(num(raw.level, 1, 1));
    d.xp = Math.floor(num(raw.xp, 0, 0));
    d.tutorialDone = Boolean(raw.tutorialDone);

    if (Array.isArray(raw.owned)) {
      const cleaned = raw.owned.filter(
        (id) => typeof id === "string" && validSkinIds.has(id),
      );
      if (!cleaned.includes("classic")) cleaned.unshift("classic");
      d.owned = Array.from(new Set(cleaned));
    }
    if (typeof raw.skin === "string" && d.owned.includes(raw.skin)) {
      d.skin = raw.skin;
    }

    if (raw.settings && typeof raw.settings === "object") {
      d.settings.snd = raw.settings.snd !== false && raw.settings.snd !== 0;
      d.settings.music =
        raw.settings.music !== false && raw.settings.music !== 0;
      d.settings.vib = raw.settings.vib !== false && raw.settings.vib !== 0;
      d.settings.low = Boolean(raw.settings.low);
      d.settings.symbols =
        raw.settings.symbols !== false && raw.settings.symbols !== 0;
    }

    if (raw.ach && typeof raw.ach === "object" && !Array.isArray(raw.ach)) {
      for (const k of Object.keys(raw.ach)) {
        if (raw.ach[k]) d.ach[k] = 1;
      }
    }

    if (raw.daily && typeof raw.daily === "object") {
      d.daily.streak = Math.min(7, Math.floor(num(raw.daily.streak, 0, 0)));
      d.daily.bestStreak = Math.floor(
        num(raw.daily.bestStreak, d.daily.streak, 0),
      );
      d.daily.lastClaimDay =
        typeof raw.daily.lastClaimDay === "string"
          ? raw.daily.lastClaimDay
          : "";
      d.daily.bonusClaimedDay =
        typeof raw.daily.bonusClaimedDay === "string"
          ? raw.daily.bonusClaimedDay
          : "";
    }

    if (raw.missions && typeof raw.missions === "object") {
      d.missions.dayKey =
        typeof raw.missions.dayKey === "string" ? raw.missions.dayKey : "";
      if (Array.isArray(raw.missions.items)) {
        d.missions.items = raw.missions.items
          .filter((it) => it && typeof it.id === "string")
          .map((it) => ({
            id: it.id,
            progress: Math.floor(num(it.progress, 0, 0)),
            claimed: Boolean(it.claimed),
          }));
      }
      d.missions.weekKey =
        typeof raw.missions.weekKey === "string" ? raw.missions.weekKey : "";
      if (raw.missions.weekly && typeof raw.missions.weekly.id === "string") {
        d.missions.weekly = {
          id: raw.missions.weekly.id,
          progress: Math.floor(num(raw.missions.weekly.progress, 0, 0)),
          claimed: Boolean(raw.missions.weekly.claimed),
        };
      }
    }

    if (raw.stats && typeof raw.stats === "object") {
      const st = raw.stats;
      d.stats.totalSessionMs = num(st.totalSessionMs, 0, 0);
      d.stats.totalScore = Math.floor(num(st.totalScore, 0, 0));
      d.stats.obstaclesEncountered = Math.floor(
        num(st.obstaclesEncountered, 0, 0),
      );
      d.stats.obstaclesCleared = Math.floor(num(st.obstaclesCleared, 0, 0));
      d.stats.perfectPasses = Math.floor(num(st.perfectPasses, 0, 0));
      d.stats.bestCombo = Math.floor(num(st.bestCombo, 1, 1));
      d.stats.shiftsUsed = Math.floor(num(st.shiftsUsed, 0, 0));
      d.stats.adRequests = Math.floor(num(st.adRequests, 0, 0));
      d.stats.adCompletions = Math.floor(num(st.adCompletions, 0, 0));
      d.stats.adFailures = Math.floor(num(st.adFailures, 0, 0));
      if (st.rewardedUses && typeof st.rewardedUses === "object") {
        for (const k of Object.keys(d.stats.rewardedUses)) {
          d.stats.rewardedUses[k] = Math.floor(num(st.rewardedUses[k], 0, 0));
        }
      }
    }

    return d;
  }

  function migrateV1(v1) {
    const d = defaultState();
    if (!v1 || typeof v1 !== "object") return d;
    d.hi = Math.floor(num(v1.hi, 0, 0));
    d.coins = Math.floor(num(v1.coins, 0, 0));
    d.tc = Math.floor(num(v1.tc, 0, 0));
    d.games = Math.floor(num(v1.games, 0, 0));
    d.tutorialDone = d.games > 0;
    const map = PJ.CONST.V1_SKIN_MAP;
    if (Array.isArray(v1.owned)) {
      const mapped = v1.owned.map((idx) => map[idx]).filter(Boolean);
      d.owned = Array.from(new Set(["classic", ...mapped]));
    }
    if (
      typeof v1.skin === "number" &&
      map[v1.skin] &&
      d.owned.includes(map[v1.skin])
    ) {
      d.skin = map[v1.skin];
    }
    d.settings.snd = v1.snd !== 0;
    d.settings.vib = v1.vib !== 0;
    d.settings.low = Boolean(v1.low);

    // Map v1 achievement titles to v2 IDs
    const v1AchMap = {
      "First Steps": "first_steps",
      "Warm Up": "warm_up",
      "Rising Star": "rising_star",
      "Color Master": "color_master",
      "Neon Legend": "neon_legend",
      "Coin Hoarder": "coin_hoarder",
      "Rich Rush": "rich_rush",
      Fashionista: "fashionista",
      Collector: "collector",
      Dedicated: "dedicated",
    };
    if (v1.ach && typeof v1.ach === "object") {
      for (const k of Object.keys(v1.ach)) {
        if (v1.ach[k] && v1AchMap[k]) d.ach[v1AchMap[k]] = 1;
      }
    }
    return sanitize(d);
  }

  let state = defaultState();
  let lastCorruptedRecovery = false;

  function readLocal(key) {
    try {
      return global.localStorage ? global.localStorage.getItem(key) : null;
    } catch (_e) {
      return null;
    }
  }

  function writeLocal(key, val) {
    try {
      if (global.localStorage) global.localStorage.setItem(key, val);
    } catch (_e) {
      // Ignore quota / private browsing errors cleanly
    }
  }

  function load() {
    lastCorruptedRecovery = false;
    const rawV2 = readLocal(SAVE_KEY);
    if (rawV2 !== null) {
      try {
        const parsed = JSON.parse(rawV2);
        state = sanitize(parsed);
        return state;
      } catch (_err) {
        // Corrupted v2 save — recover safely to default or v1 backup
        lastCorruptedRecovery = true;
        state = defaultState();
        save();
        return state;
      }
    }

    const rawV1 = readLocal(LEGACY_V1_KEY);
    if (rawV1 !== null) {
      try {
        const parsedV1 = JSON.parse(rawV1);
        state = migrateV1(parsedV1);
        save();
        return state;
      } catch (_err2) {
        lastCorruptedRecovery = true;
      }
    }

    state = defaultState();
    return state;
  }

  function save() {
    const serialized = JSON.stringify(state);
    writeLocal(SAVE_KEY, serialized);
    if (PJ.Ads && typeof PJ.Ads.syncDataSave === "function") {
      PJ.Ads.syncDataSave(SAVE_KEY, serialized);
    }
  }

  function mergeCloudSave(cloudRaw) {
    if (!cloudRaw || typeof cloudRaw !== "string") return false;
    try {
      const parsed = sanitize(JSON.parse(cloudRaw));
      // Keep the richer progress between local and cloud
      if (
        parsed.hi > state.hi ||
        parsed.tc > state.tc ||
        parsed.games > state.games ||
        parsed.owned.length > state.owned.length
      ) {
        state.hi = Math.max(state.hi, parsed.hi);
        state.coins = Math.max(state.coins, parsed.coins);
        state.tc = Math.max(state.tc, parsed.tc);
        state.games = Math.max(state.games, parsed.games);
        state.level = Math.max(state.level, parsed.level);
        state.xp = Math.max(state.xp, parsed.xp);
        state.tutorialDone = state.tutorialDone || parsed.tutorialDone;
        state.owned = Array.from(new Set([...state.owned, ...parsed.owned]));
        Object.assign(state.ach, parsed.ach);
        save();
        return true;
      }
    } catch (_e) {
      // Ignore invalid cloud payload
    }
    return false;
  }

  function reset() {
    state = defaultState();
    save();
    return state;
  }

  PJ.Save = {
    SAVE_KEY,
    load,
    save,
    reset,
    sanitize,
    migrateV1,
    mergeCloudSave,
    todayKey,
    weekKey,
    get: () => state,
    wasCorruptedRecovered: () => lastCorruptedRecovery,
  };
})(window);
