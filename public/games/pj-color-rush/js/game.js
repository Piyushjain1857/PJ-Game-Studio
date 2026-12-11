/* ==========================================================================
   PJ Color Rush — Core Game Engine, Physics, Sub-Stepped Collisions,
   Combo Multiplier, Perfect Pass, Prism Shift & Interactive Tutorial
   ========================================================================== */
(function (global) {
  "use strict";

  const PJ = (global.PJColorRush = global.PJColorRush || {});

  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const view = { cw: 0, ch: 0, dpr: 1, scale: 1, ox: 0, lh: 600 };

  let state = "splash"; // splash | menu | ready | play | paused | dying | over
  let prevPlayState = "play";
  let game = null;
  let rafId = 0;
  let lastTs = 0;
  let bgT = 0;
  let dieT = 0;
  let trialSkinId = null;
  let trialActiveInRun = false;

  const rnd = (n) => Math.floor(Math.random() * n);

  function resize() {
    const s = PJ.Save.get();
    view.cw = global.innerWidth;
    view.ch = global.innerHeight;
    view.dpr = Math.min(global.devicePixelRatio || 1, s.settings.low ? 1 : 2);
    canvas.width = Math.max(1, Math.round(view.cw * view.dpr));
    canvas.height = Math.max(1, Math.round(view.ch * view.dpr));
    view.scale = Math.min(view.cw / PJ.CONST.LW, view.ch / 560);
    view.ox = (view.cw - PJ.CONST.LW * view.scale) / 2;
    view.lh = view.ch / view.scale;
  }

  function spawnNextObstacle() {
    const isTut = game.tutorialMode && game.obstaclesSpawned < 2;
    const obs = PJ.Obstacles.create(
      game.score,
      game.lastType,
      game.nextTop,
      isTut,
    );
    game.lastType = obs.type;
    game.obstaclesSpawned += 1;

    // Color Switcher Prism before each obstacle (except very first tutorial ring so ball matches Cyan cleanly)
    const gapMidY = game.nextTop - (isTut ? 156 : PJ.CONST.OBSTACLE_GAP) * 0.5;
    if (!(game.tutorialMode && game.obstaclesSpawned === 1)) {
      game.items.push({
        kind: "switcher",
        x: 180,
        y: gapMidY,
        collected: false,
      });
    }

    // Extra embedded items (e.g. shifter_chamber)
    if (obs.itemsExtra && obs.itemsExtra.length > 0) {
      for (let i = 0; i < obs.itemsExtra.length; i++) {
        game.items.push(obs.itemsExtra[i]);
      }
    }

    // Virtual coins placed safely
    if (Math.random() < 0.68 || game.tutorialMode) {
      const coinY =
        obs.type === "conveyor" ||
        obs.type === "shifter_chamber" ||
        obs.type === "pendulum_gates"
          ? obs.y - obs.ext - 28
          : obs.y;
      game.items.push({ kind: "coin", x: 180, y: coinY, collected: false });
    }

    game.nextTop = obs.y - obs.ext;
    game.obs.push(obs);
  }

  function resetRun(forceTutorial) {
    const s = PJ.Save.get();
    const isTut = Boolean(forceTutorial || !s.tutorialDone);
    const activeSkin = trialSkinId || s.skin;
    trialActiveInRun = Boolean(trialSkinId);

    game = {
      score: 0,
      runCoins: 0,
      coinsDoubled: false,
      obstaclesCleared: 0,
      obstaclesEncountered: 0,
      obstaclesSpawned: 0,
      perfects: 0,
      shiftsUsed: 0,
      comboStreak: 0,
      maxCombo: 1,
      multiplier: 1,
      comboTimer: 0,
      charges: isTut ? 1 : 0,
      zoneIndex: 0,
      t: 0,
      cam: -view.lh * 0.62,
      ball: { x: 180, y: 0, vy: 0, c: isTut ? 0 : rnd(4) },
      obs: [],
      items: [],
      nextTop: -40,
      lastType: "",
      revived: false,
      inv: 0,
      newBest: false,
      activeSkin,
      tutorialMode: isTut,
      tutorialStep: isTut ? 0 : 3, // 0=jump, 1=match, 2=shift/switcher, 3=done
    };

    while (game.nextTop > game.cam - 340) {
      spawnNextObstacle();
    }
    PJ.Renderer.clearEffects();
  }

  function startRun(forceTutorial) {
    if (
      document.activeElement &&
      typeof document.activeElement.blur === "function"
    ) {
      document.activeElement.blur();
    }
    resetRun(forceTutorial);
    state = "ready";
    PJ.Audio.setMusicActive(false);
    PJ.UI.showScreen(null);
    PJ.UI.setHudVisible(true);
    PJ.UI.syncHud(game, state);
  }

  function jump() {
    if (PJ.Ads && PJ.Ads.isBusy()) return;
    if (state === "ready") {
      state = "play";
      if (game.tutorialMode && game.tutorialStep === 0) {
        game.tutorialStep = 1;
      }
      PJ.Analytics.startSession();
      PJ.Audio.setMusicActive(true);
      if (PJ.Ads) PJ.Ads.gameplayStart();
    }
    if (state !== "play") return;

    game.ball.vy = -PJ.CONST.JUMP_VEL;
    PJ.Audio.play("jump");
    PJ.Audio.vibrate(10);
    PJ.Renderer.spawnBurst(
      game.ball.x,
      game.ball.y + PJ.CONST.BALL_RADIUS,
      4,
      PJ.CONST.COLORS[game.ball.c],
      68,
      0.36,
    );
    PJ.UI.syncHud(game, state);
  }

  function triggerShift() {
    if (PJ.Ads && PJ.Ads.isBusy()) return;
    if (state !== "play" || !game || game.charges <= 0) return;

    let nextColor = PJ.Obstacles.getApproachingColor(
      game.obs,
      game.ball,
      game.t,
    );
    if (nextColor === game.ball.c) {
      nextColor = (game.ball.c + 1) % 4;
    }

    game.charges -= 1;
    game.ball.c = nextColor;
    game.inv = Math.max(game.inv, 0.28);
    game.shiftsUsed += 1;

    PJ.Audio.play("shift");
    PJ.Audio.vibrate(18);
    PJ.Renderer.spawnShockwave(
      game.ball.x,
      game.ball.y,
      PJ.CONST.COLORS[nextColor],
      54,
    );
    PJ.Renderer.spawnBurst(
      game.ball.x,
      game.ball.y,
      14,
      PJ.CONST.COLORS[nextColor],
      160,
      0.45,
    );
    PJ.Renderer.spawnFloatingText(
      game.ball.x,
      game.ball.y - 22,
      "PRISM SHIFT!",
      PJ.CONST.COLORS[nextColor],
      1.05,
    );

    if (game.tutorialMode && game.tutorialStep === 2) {
      completeTutorial();
    }

    PJ.Retention.recordProgress("shifts", 1, false);
    PJ.UI.syncHud(game, state);
  }

  function completeTutorial() {
    const s = PJ.Save.get();
    game.tutorialMode = false;
    game.tutorialStep = 3;
    if (!s.tutorialDone) {
      s.tutorialDone = true;
      s.coins += 25;
      s.tc += 25;
      PJ.Retention.addXp(60, true);
      PJ.Save.save();
      PJ.UI.toast("Tutorial Complete! +25 coins");
      PJ.Audio.play("ach");
    }
    PJ.UI.syncHud(game, state);
  }

  function pause(openMenu) {
    if (state !== "play" && state !== "ready") return;
    prevPlayState = state;
    state = "paused";
    PJ.Audio.setMusicActive(false);
    if (PJ.Ads) PJ.Ads.gameplayStop();
    PJ.Save.save();
    if (openMenu !== false) {
      PJ.UI.showScreen("pause");
    }
  }

  function resume() {
    if (state !== "paused") return;
    state = prevPlayState;
    if (game) game.inv = Math.max(game.inv, 0.55);
    PJ.UI.showScreen(null);
    PJ.UI.setHudVisible(true);
    if (state === "play") {
      PJ.Audio.setMusicActive(true);
      if (PJ.Ads) PJ.Ads.gameplayStart();
    }
    lastTs = performance.now();
    PJ.UI.syncHud(game, state);
  }

  function die() {
    if (state === "dying" || state === "over") return;
    state = "dying";
    dieT = 0.72;
    PJ.Audio.setMusicActive(false);
    if (PJ.Ads) PJ.Ads.gameplayStop();

    const b = game.ball;
    for (let k = 0; k < 4; k++) {
      PJ.Renderer.spawnBurst(b.x, b.y, 14, PJ.CONST.COLORS[k], 255, 0.85);
    }
    PJ.Renderer.spawnShockwave(b.x, b.y, "#ff4b6e", 88);
    PJ.Audio.play("over");
    PJ.Audio.vibrate([45, 30, 80]);

    const s = PJ.Save.get();
    s.games += 1;
    if (game.score > s.hi) {
      s.hi = game.score;
      game.newBest = true;
      if (PJ.Ads) PJ.Ads.happytime();
    }

    PJ.Retention.recordProgress("games", 1, false);
    PJ.Retention.recordProgress("bestRunScore", game.score, true);
    PJ.Retention.recordProgress("bestCombo", game.maxCombo, true);
    PJ.Retention.checkAchievements({
      score: game.score,
      obstacles: game.obstaclesCleared,
      maxCombo: game.maxCombo,
    });
    PJ.Analytics.recordRunEnd({
      score: game.score,
      obstaclesEncountered: game.obstaclesEncountered,
      obstaclesCleared: game.obstaclesCleared,
      perfects: game.perfects,
      maxCombo: game.maxCombo,
      shiftsUsed: game.shiftsUsed,
    });

    if (trialActiveInRun) {
      trialSkinId = null;
      trialActiveInRun = false;
    }

    PJ.Save.save();
  }

  function revive() {
    if (!game || game.revived || state !== "over") return;
    game.revived = true;
    const b = game.ball;
    b.y = Math.min(b.y, game.cam + view.lh * 0.54);
    b.vy = -PJ.CONST.JUMP_VEL * 0.92;
    game.inv = 2.2;
    game.comboTimer = 0;
    game.comboStreak = 0;
    game.multiplier = 1;
    game.obs = game.obs.filter((o) => Math.abs(o.y - b.y) > o.ext + 78);
    game.items = game.items.filter((it) => Math.abs(it.y - b.y) > 78);

    state = "play";
    PJ.UI.showScreen(null);
    PJ.UI.setHudVisible(true);
    PJ.Audio.setMusicActive(true);
    if (PJ.Ads) PJ.Ads.gameplayStart();
    PJ.Renderer.spawnShockwave(b.x, b.y, "#00f0ff", 72);
    lastTs = performance.now();
    PJ.UI.syncHud(game, state);
  }

  function doubleRunCoins() {
    if (!game || game.coinsDoubled || game.runCoins <= 0) return 0;
    const bonus = game.runCoins;
    const s = PJ.Save.get();
    game.coinsDoubled = true;
    game.runCoins += bonus;
    s.coins += bonus;
    s.tc += bonus;
    PJ.Retention.recordProgress("coins", bonus, false);
    PJ.Retention.checkAchievements({
      score: game.score,
      obstacles: game.obstaclesCleared,
      maxCombo: game.maxCombo,
    });
    PJ.Save.save();
    PJ.Audio.play("ach");
    return bonus;
  }

  function handleObstacleCleared(o) {
    o.passed = true;
    game.obstaclesCleared += 1;

    const isPerfect = o.entered && o.minCenterScore >= 0.42;
    if (game.comboTimer > 0) {
      game.comboStreak += isPerfect ? 2 : 1;
    } else {
      game.comboStreak = isPerfect ? 2 : 1;
    }
    game.comboTimer = PJ.CONST.COMBO_WINDOW;
    game.multiplier = 1 + Math.min(4, Math.floor(game.comboStreak / 2));
    game.maxCombo = Math.max(game.maxCombo, game.multiplier);

    const points = game.multiplier;
    game.score += points;

    let bonusXp = 10 * game.multiplier;
    if (isPerfect) {
      game.perfects += 1;
      bonusXp += 15;
      if (game.charges < PJ.CONST.MAX_PRISM_CHARGES) {
        game.charges += 1;
      }
      if (game.multiplier >= 2) {
        const s = PJ.Save.get();
        game.runCoins += 1;
        s.coins += 1;
        s.tc += 1;
        PJ.Retention.recordProgress("coins", 1, false);
      }
      PJ.Audio.play("perfect", game.multiplier);
      PJ.Renderer.spawnShockwave(game.ball.x, game.ball.y, "#ffe600", 62);
      PJ.Renderer.spawnFloatingText(
        game.ball.x,
        game.ball.y - 26,
        "PERFECT +" +
          points +
          (game.multiplier > 1 ? " (x" + game.multiplier + ")" : ""),
        "#ffe600",
        1.12,
      );
      PJ.Retention.recordProgress("perfects", 1, false);
    } else {
      PJ.Audio.play("score");
      if (game.multiplier > 1) {
        PJ.Renderer.spawnFloatingText(
          game.ball.x,
          game.ball.y - 22,
          "x" + game.multiplier + " +" + points,
          "#00f0ff",
          0.96,
        );
      }
    }

    // Zone Transition Banner
    const newZone = PJ.Renderer.getZoneForScore(game.score);
    const zIdx = PJ.CONST.ZONES.indexOf(newZone);
    if (zIdx > game.zoneIndex) {
      game.zoneIndex = zIdx;
      PJ.UI.showZoneBanner(
        "ZONE " + (zIdx + 1) + ": " + newZone.name.toUpperCase(),
      );
    }

    // Tutorial progression
    if (game.tutorialMode) {
      if (game.tutorialStep === 1) {
        game.tutorialStep = 2;
      } else if (game.tutorialStep === 2 && game.obstaclesCleared >= 2) {
        completeTutorial();
      }
    }

    PJ.Retention.addXp(bonusXp, false);
    PJ.Retention.recordProgress("obstacles", 1, false);
    PJ.Retention.recordProgress("bestRunScore", game.score, true);
    PJ.Retention.recordProgress("bestCombo", game.maxCombo, true);
    PJ.Retention.checkAchievements({
      score: game.score,
      obstacles: game.obstaclesCleared,
      maxCombo: game.maxCombo,
    });

    PJ.UI.pulseScore();
    PJ.UI.syncHud(game, state);
  }

  function stepGameplay(dt) {
    game.t += dt;
    if (game.inv > 0) game.inv = Math.max(0, game.inv - dt);

    if (game.comboTimer > 0) {
      game.comboTimer = Math.max(0, game.comboTimer - dt);
      if (game.comboTimer === 0) {
        game.comboStreak = 0;
        game.multiplier = 1;
      }
    }

    const b = game.ball;
    // Sub-step vertical physics so ball moves <= 3.5px per sub-step (prevents collision tunneling)
    const maxStepDist = Math.abs(b.vy * dt) + 0.5 * PJ.CONST.GRAVITY * dt * dt;
    const subSteps = Math.max(1, Math.min(10, Math.ceil(maxStepDist / 3.5)));
    const subDt = dt / subSteps;

    for (let sIdx = 0; sIdx < subSteps; sIdx++) {
      const subTime = game.t - dt + subDt * (sIdx + 1);
      b.vy = Math.min(b.vy + PJ.CONST.GRAVITY * subDt, PJ.CONST.MAX_FALL_VEL);
      b.y += b.vy * subDt;

      for (let i = 0; i < game.obs.length; i++) {
        const o = game.obs[i];
        if (!o.counted && b.y <= o.y + o.ext) {
          o.counted = true;
          game.obstaclesEncountered += 1;
        }
        if (!o.passed && b.y < o.y - o.ext) {
          handleObstacleCleared(o);
        }
        if (Math.abs(o.y - b.y) <= o.ext + PJ.CONST.BALL_RADIUS + 8) {
          const evalRes = PJ.Obstacles.evaluate(o, b, subTime);
          if (evalRes.overlapMatch) {
            o.entered = true;
            if (evalRes.centerScore < o.minCenterScore) {
              o.minCenterScore = evalRes.centerScore;
            }
          }
          if (game.inv <= 0 && evalRes.hit) {
            die();
            return;
          }
        }
      }
    }

    // Smooth upward camera follow
    const targetCam = b.y - view.lh * 0.45;
    if (targetCam < game.cam) {
      game.cam += (targetCam - game.cam) * Math.min(1, dt * 9.5);
    }

    while (game.nextTop > game.cam - 340) {
      spawnNextObstacle();
    }

    PJ.Renderer.emitSkinTrail(game.activeSkin, b.x, b.y, b.c);

    // Collect items
    const s = PJ.Save.get();
    for (let i = 0; i < game.items.length; i++) {
      const it = game.items[i];
      if (it.collected) continue;
      const dist = Math.hypot(b.x - it.x, b.y - it.y);
      if (it.kind === "switcher" && dist < PJ.CONST.BALL_RADIUS + 13) {
        it.collected = true;
        b.c = (b.c + 1 + rnd(3)) % 4;
        PJ.Renderer.spawnBurst(it.x, it.y, 16, PJ.CONST.COLORS[b.c], 175, 0.55);
        PJ.Renderer.spawnShockwave(it.x, it.y, PJ.CONST.COLORS[b.c], 44);
        PJ.Audio.play("switch");
        PJ.UI.syncHud(game, state);
      } else if (it.kind === "coin" && dist < PJ.CONST.BALL_RADIUS + 11) {
        it.collected = true;
        game.runCoins += 1;
        s.coins += 1;
        s.tc += 1;
        PJ.Retention.addXp(5, true);
        PJ.Retention.recordProgress("coins", 1, false);
        PJ.Retention.checkAchievements({
          score: game.score,
          obstacles: game.obstaclesCleared,
          maxCombo: game.maxCombo,
        });
        PJ.Renderer.spawnBurst(it.x, it.y, 8, "#ffe600", 140, 0.45);
        PJ.Renderer.spawnFloatingText(
          it.x + 16,
          it.y - 6,
          "+1",
          "#ffe600",
          0.85,
        );
        PJ.Audio.play("coin");
        PJ.UI.syncHud(game, state);
      }
    }

    // Prune off-screen entities below camera
    const bottomBound = game.cam + view.lh + 220;
    game.obs = game.obs.filter((o) => o.y - o.ext < bottomBound);
    game.items = game.items.filter((it) => !it.collected && it.y < bottomBound);

    if (b.y > game.cam + view.lh + 34) {
      die();
    }
  }

  function tick(ts) {
    rafId = global.requestAnimationFrame(tick);
    const dt = Math.min(Math.max((ts - lastTs) / 1000, 0), 0.05) || 0;
    lastTs = ts;
    bgT += dt;

    if (state === "play") {
      stepGameplay(dt);
      if (state === "play") {
        PJ.UI.syncHudDynamic(game);
      }
    } else if (state === "ready") {
      if (game) game.t += dt;
    } else if (state === "dying") {
      dieT -= dt;
      if (dieT <= 0) {
        state = "over";
        PJ.UI.showGameOver(game);
      }
    }

    PJ.Renderer.updateEffects(dt);
    PJ.Renderer.renderFrame(ctx, view, game, state, bgT);
  }

  function startLoop() {
    if (rafId) return;
    lastTs = performance.now();
    rafId = global.requestAnimationFrame(tick);
  }

  function goMenu() {
    if (state === "play" || state === "ready") {
      if (PJ.Ads) PJ.Ads.gameplayStop();
    }
    PJ.Audio.setMusicActive(false);
    state = "menu";
    PJ.UI.setHudVisible(false);
    PJ.UI.refreshMenu();
    PJ.UI.showScreen("menu");
  }

  function setTrialSkin(skinId) {
    trialSkinId = skinId;
  }

  PJ.Game = {
    canvas,
    resize,
    startLoop,
    startRun,
    jump,
    triggerShift,
    pause,
    resume,
    revive,
    doubleRunCoins,
    goMenu,
    setTrialSkin,
    getTrialSkin: () => trialSkinId,
    getState: () => state,
    setState: (s) => {
      state = s;
    },
    getGame: () => game,
  };
})(window);
