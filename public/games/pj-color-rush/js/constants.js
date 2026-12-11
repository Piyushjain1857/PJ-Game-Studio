/* ==========================================================================
   PJ Color Rush — Constants, Palette, Symbols, Skins, Missions & Achievements
   ========================================================================== */
(function (global) {
  "use strict";

  const PJ = (global.PJColorRush = global.PJColorRush || {});

  const TAU = Math.PI * 2;
  const LW = 360;
  const BALL_RADIUS = 10;
  const GRAVITY = 1140;
  const JUMP_VEL = 405;
  const MAX_FALL_VEL = 610;
  const OBSTACLE_GAP = 166;
  const COMBO_WINDOW = 3.4; // seconds to keep combo alive between obstacle clears
  const MAX_PRISM_CHARGES = 3;

  // 4 signature neon colors paired with high-contrast accessibility symbols
  const COLORS = ["#00f0ff", "#ff2d95", "#ffe600", "#9d4dff"];
  const COLOR_NAMES = ["Cyan", "Magenta", "Gold", "Violet"];
  const COLOR_SYMBOLS = ["circle", "diamond", "triangle", "cross"];
  const COLOR_ICONS = ["●", "◆", "▲", "✚"];

  // Altitude Zones that shift cosmic backdrop tone every 10 points
  const ZONES = [
    {
      minScore: 0,
      name: "Neon Grid",
      top: "#08071a",
      bot: "#150a2e",
      accent: "#00f0ff",
    },
    {
      minScore: 10,
      name: "Solar Prism",
      top: "#11071d",
      bot: "#240c30",
      accent: "#ff2d95",
    },
    {
      minScore: 25,
      name: "Hyper Gold",
      top: "#0c0b1e",
      bot: "#1f1636",
      accent: "#ffe600",
    },
    {
      minScore: 45,
      name: "Quantum Rift",
      top: "#050b1c",
      bot: "#0c233a",
      accent: "#2dff9a",
    },
    {
      minScore: 70,
      name: "Aurora Core",
      top: "#130520",
      bot: "#2b0b42",
      accent: "#9d4dff",
    },
  ];

  // 24 distinct unlockable skins (all obtainable via virtual coins)
  // Legacy v1 index mapping preserved in v1Map for save migration:
  // v1: [Classic, Halo, Core, Diamond, Hex, Star, Orbit, Comet, Eclipse, Target, Delta, Ghost]
  const SKINS = [
    {
      id: "classic",
      name: "Classic Ball",
      price: 0,
      trail: "glow",
      shape: "orb",
      desc: "Crisp luminous core with adaptive symbol.",
    },
    {
      id: "neon",
      name: "Neon Ball",
      price: 50,
      trail: "spark",
      shape: "neon",
      desc: "Twin neon tube aura with crisp light sparks.",
    },
    {
      id: "fire",
      name: "Fire Ball",
      price: 100,
      trail: "ember",
      shape: "fire",
      desc: "Blazing ember crown & rising flame trail.",
    },
    {
      id: "ice",
      name: "Ice Ball",
      price: 125,
      trail: "frost",
      shape: "ice",
      desc: "Crystalline frost facets & chill glitter.",
    },
    {
      id: "halo",
      name: "Halo Orb",
      price: 150,
      trail: "ring",
      shape: "halo",
      desc: "Floating celestial energy halo.",
    },
    {
      id: "galaxy",
      name: "Galaxy Ball",
      price: 175,
      trail: "stardust",
      shape: "galaxy",
      desc: "Starfield core with orbiting micro-moons.",
    },
    {
      id: "hex",
      name: "Hex Core",
      price: 200,
      trail: "spark",
      shape: "hex",
      desc: "Rotating bevel hexagon vector frame.",
    },
    {
      id: "electric",
      name: "Electric Ball",
      price: 225,
      trail: "bolt",
      shape: "electric",
      desc: "Crackling high-voltage plasma arcs.",
    },
    {
      id: "star",
      name: "Starlight",
      price: 250,
      trail: "stardust",
      shape: "star",
      desc: "Five-point star emblem with sparkle wake.",
    },
    {
      id: "rainbow",
      name: "Rainbow Ball",
      price: 275,
      trail: "prism",
      shape: "rainbow",
      desc: "Iridescent rotating spectral ring & prism dust.",
    },
    {
      id: "comet",
      name: "Comet",
      price: 325,
      trail: "comet",
      shape: "comet",
      desc: "High-velocity aerodynamic tail streak.",
    },
    {
      id: "golden",
      name: "Golden Ball",
      price: 350,
      trail: "gold",
      shape: "golden",
      desc: "Gleaming gilded sheen & gold shimmer wake.",
    },
    {
      id: "eclipse",
      name: "Eclipse",
      price: 375,
      trail: "glow",
      shape: "eclipse",
      desc: "Dark obsidian core with bright solar corona.",
    },
    {
      id: "diamond",
      name: "Diamond Ball",
      price: 425,
      trail: "prism",
      shape: "diamond",
      desc: "Sharp faceted jewel with prism refractions.",
    },
    {
      id: "target",
      name: "Target Pulse",
      price: 450,
      trail: "ring",
      shape: "target",
      desc: "Concentric radar reticle with pulse waves.",
    },
    {
      id: "glitch",
      name: "Glitch Ball",
      price: 500,
      trail: "glitch",
      shape: "glitch",
      desc: "RGB chromatic jitter slices & pixel wake.",
    },
    {
      id: "delta",
      name: "Delta Prism",
      price: 525,
      trail: "comet",
      shape: "delta",
      desc: "Supersonic triangular vector shuttle.",
    },
    {
      id: "plasma",
      name: "Plasma Ball",
      price: 600,
      trail: "bolt",
      shape: "plasma",
      desc: "Dual orbiting twin plasma nodes.",
    },
    {
      id: "phantom",
      name: "Phantom",
      price: 650,
      trail: "ghost",
      shape: "phantom",
      desc: "Translucent spectral orb with echo wisps.",
    },
    {
      id: "cyber",
      name: "Cyber Ball",
      price: 700,
      trail: "glitch",
      shape: "cyber",
      desc: "Hex-grid tech visor & laser scanline.",
    },
    {
      id: "lotus",
      name: "Lotus Nova",
      price: 750,
      trail: "prism",
      shape: "lotus",
      desc: "Blooming six-petal geometric mandala.",
    },
    {
      id: "vortex",
      name: "Vortex",
      price: 850,
      trail: "ring",
      shape: "vortex",
      desc: "Spinning turbine vortex core.",
    },
    {
      id: "aurora",
      name: "Aurora Crown",
      price: 1000,
      trail: "stardust",
      shape: "aurora",
      desc: "Shimmering ribbon waves & polar stars.",
    },
    {
      id: "infinity",
      name: "Infinity Core",
      price: 1250,
      trail: "prism",
      shape: "infinity",
      desc: "Dual-loop hyper-torus prestige core.",
    },
  ];

  // Map v1 numeric skin indices (0..11) to v2 skin IDs
  const V1_SKIN_MAP = [
    "classic",
    "halo",
    "neon",
    "diamond",
    "hex",
    "star",
    "galaxy",
    "comet",
    "eclipse",
    "target",
    "delta",
    "phantom",
  ];

  // 7-day Daily Reward cycle
  const DAILY_REWARDS = [
    { day: 1, coins: 50, xp: 40, label: "Day 1" },
    { day: 2, coins: 75, xp: 60, label: "Day 2" },
    { day: 3, coins: 100, xp: 80, label: "Day 3" },
    { day: 4, coins: 150, xp: 100, label: "Day 4" },
    { day: 5, coins: 200, xp: 125, label: "Day 5" },
    { day: 6, coins: 300, xp: 160, label: "Day 6" },
    { day: 7, coins: 500, xp: 250, label: "Day 7 Mega" },
  ];

  // Daily mission templates (3 picked deterministically per calendar date)
  const DAILY_MISSION_POOL = [
    {
      id: "cross_20",
      title: "Gate Runner",
      desc: "Cross 20 obstacles",
      metric: "obstacles",
      target: 20,
      rewardCoins: 60,
      rewardXp: 80,
    },
    {
      id: "coins_40",
      title: "Coin Magnet",
      desc: "Collect 40 coins",
      metric: "coins",
      target: 40,
      rewardCoins: 70,
      rewardXp: 80,
    },
    {
      id: "score_25",
      title: "Rush Surge",
      desc: "Reach a score of 25 in one run",
      metric: "bestRunScore",
      target: 25,
      rewardCoins: 85,
      rewardXp: 100,
    },
    {
      id: "games_5",
      title: "Warm-Up Circuit",
      desc: "Complete 5 games",
      metric: "games",
      target: 5,
      rewardCoins: 55,
      rewardXp: 75,
    },
    {
      id: "perfect_8",
      title: "Laser Precision",
      desc: "Land 8 Perfect Passes",
      metric: "perfects",
      target: 8,
      rewardCoins: 75,
      rewardXp: 90,
    },
    {
      id: "combo_3",
      title: "Flow State",
      desc: "Reach a x3 Combo multiplier",
      metric: "bestCombo",
      target: 3,
      rewardCoins: 65,
      rewardXp: 85,
    },
    {
      id: "shift_4",
      title: "Phase Tactician",
      desc: "Trigger Prism Shift 4 times",
      metric: "shifts",
      target: 4,
      rewardCoins: 65,
      rewardXp: 80,
    },
    {
      id: "score_15",
      title: "Quick Ascent",
      desc: "Reach a score of 15 in one run",
      metric: "bestRunScore",
      target: 15,
      rewardCoins: 50,
      rewardXp: 70,
    },
  ];

  // Weekly challenge pool (1 picked per ISO week)
  const WEEKLY_CHALLENGE_POOL = [
    {
      id: "w_obs_150",
      title: "Weekly Gauntlet",
      desc: "Cross 150 obstacles this week",
      metric: "obstacles",
      target: 150,
      rewardCoins: 350,
      rewardXp: 260,
    },
    {
      id: "w_coins_250",
      title: "Weekly Treasury",
      desc: "Collect 250 coins this week",
      metric: "coins",
      target: 250,
      rewardCoins: 350,
      rewardXp: 260,
    },
    {
      id: "w_perf_45",
      title: "Weekly Sharpshooter",
      desc: "Land 45 Perfect Passes this week",
      metric: "perfects",
      target: 45,
      rewardCoins: 400,
      rewardXp: 300,
    },
  ];

  // 14 Achievements
  const ACHIEVEMENTS = [
    {
      id: "first_steps",
      name: "First Steps",
      desc: "Clear 1 obstacle",
      reward: 25,
      check: (s, r) => r.obstacles >= 1 || s.stats.obstaclesCleared >= 1,
    },
    {
      id: "warm_up",
      name: "Warm Up",
      desc: "Score 10 in one run",
      reward: 30,
      check: (s, r) => r.score >= 10 || s.hi >= 10,
    },
    {
      id: "rising_star",
      name: "Rising Star",
      desc: "Score 25 in one run",
      reward: 50,
      check: (s, r) => r.score >= 25 || s.hi >= 25,
    },
    {
      id: "color_master",
      name: "Color Master",
      desc: "Score 50 in one run",
      reward: 80,
      check: (s, r) => r.score >= 50 || s.hi >= 50,
    },
    {
      id: "neon_legend",
      name: "Neon Legend",
      desc: "Score 100 in one run",
      reward: 150,
      check: (s, r) => r.score >= 100 || s.hi >= 100,
    },
    {
      id: "perfect_touch",
      name: "Pure Center",
      desc: "Land 10 Perfect Passes total",
      reward: 40,
      check: (s) => s.stats.perfectPasses >= 10,
    },
    {
      id: "combo_king",
      name: "Hyper Combo",
      desc: "Reach a x5 Combo multiplier",
      reward: 75,
      check: (s, r) => r.maxCombo >= 5 || s.stats.bestCombo >= 5,
    },
    {
      id: "phase_bender",
      name: "Phase Bender",
      desc: "Use Prism Shift 15 times",
      reward: 50,
      check: (s) => s.stats.shiftsUsed >= 15,
    },
    {
      id: "coin_hoarder",
      name: "Coin Hoarder",
      desc: "Collect 100 coins total",
      reward: 35,
      check: (s) => s.tc >= 100,
    },
    {
      id: "rich_rush",
      name: "Rich Rush",
      desc: "Collect 500 coins total",
      reward: 100,
      check: (s) => s.tc >= 500,
    },
    {
      id: "fashionista",
      name: "Fashionista",
      desc: "Unlock any new ball skin",
      reward: 30,
      check: (s) => s.owned.length >= 2,
    },
    {
      id: "collector",
      name: "Skin Collector",
      desc: "Unlock 8 skins",
      reward: 120,
      check: (s) => s.owned.length >= 8,
    },
    {
      id: "dedicated",
      name: "Dedicated Runner",
      desc: "Play 25 games",
      reward: 60,
      check: (s) => s.games >= 25,
    },
    {
      id: "daily_devotee",
      name: "Week Streak",
      desc: "Reach Day 7 of Daily Rewards",
      reward: 150,
      check: (s) => s.daily.bestStreak >= 7,
    },
  ];

  const RANKS = [
    "Neon Rookie",
    "Prism Runner",
    "Pulse Striker",
    "Chroma Ace",
    "Quantum Jumper",
    "Solar Knight",
    "Hyper Voyager",
    "Aurora Legend",
    "Cosmic Sovereign",
  ];

  function xpForLevel(lvl) {
    return 100 + Math.max(0, lvl - 1) * 75;
  }

  function rankForLevel(lvl) {
    return RANKS[
      Math.min(RANKS.length - 1, Math.floor((Math.max(1, lvl) - 1) / 2))
    ];
  }

  PJ.CONST = {
    TAU,
    LW,
    BALL_RADIUS,
    GRAVITY,
    JUMP_VEL,
    MAX_FALL_VEL,
    OBSTACLE_GAP,
    COMBO_WINDOW,
    MAX_PRISM_CHARGES,
    COLORS,
    COLOR_NAMES,
    COLOR_SYMBOLS,
    COLOR_ICONS,
    ZONES,
    SKINS,
    V1_SKIN_MAP,
    DAILY_REWARDS,
    DAILY_MISSION_POOL,
    WEEKLY_CHALLENGE_POOL,
    ACHIEVEMENTS,
    xpForLevel,
    rankForLevel,
  };
})(window);
