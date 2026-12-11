/* ==========================================================================
   PJ Color Rush — UI Controller, Store, Retention Modals & Accessible Dialogs
   ========================================================================== */
(function (global) {
  "use strict";

  const PJ = (global.PJColorRush = global.PJColorRush || {});
  const $ = (id) => document.getElementById(id);

  let currentScreen = "splash";
  let selectedSkinId = null;
  let toastTimer = 0;
  let bannerTimer = 0;
  let splashTimer = 0;
  let awardsTab = "ach"; // 'ach' | 'stats'
  let pendingConfirmAction = null;

  function toast(msg) {
    const el = $("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("on");
    global.clearTimeout(toastTimer);
    toastTimer = global.sƒetTimeout(() => el.classList.remove("on"), 2400);
  }

  function showZoneBanner(text) {
    const el = $("hud-banner");
    if (!el) return;
    el.textContent = text;
    el.classList.add("on");
    global.clearTimeout(bannerTimer);
    bannerTimer = global.setTimeout(() => el.classList.remove("on"), 2000);
  }

  function showScreen(id) {
    currentScreen = id;
    const screens = document.querySelectorAll(".scr");
    screens.forEach((el) => {
      const on = el.id === id;
      el.classList.toggle("on", on);
      if (on) {
        el.removeAttribute("inert");
      } else {
        el.setAttribute("inert", "");
      }
    });
  }

  function setHudVisible(on) {
    const hud = $("hud");
    if (!hud) return;
    hud.classList.toggle("on", Boolean(on));
    if (on) hud.removeAttribute("inert");
    else hud.setAttribute("inert", "");
  }

  function pulseScore() {
    const sc = $("hud-score");
    if (!sc) return;
    sc.classList.remove("pop");
    void sc.offsetWidth;
    sc.classList.add("pop");
  }

  function syncHudDynamic(game) {
    if (!game) return;
    const comboWrap = $("hud-combo");
    const comboLabel = $("hud-combo-label");
    const comboFill = $("hud-combo-fill");
    if (comboWrap && comboLabel && comboFill) {
      if (game.multiplier > 1 || game.comboTimer > 0) {
        comboWrap.hidden = false;
        comboLabel.textContent =
          game.multiplier > 1
            ? "x" + game.multiplier + " COMBO"
            : "STREAK " + game.comboStreak + " · x1";
        const pct = Math.max(
          0,
          Math.min(100, (game.comboTimer / PJ.CONST.COMBO_WINDOW) * 100),
        );
        comboFill.style.inlineSize = pct.toFixed(1) + "%";
      } else {
        comboWrap.hidden = true;
      }
    }
  }

  function syncHud(game, gameState) {
    if (!game) return;
    const s = PJ.Save.get();
    $("hud-score").textContent = String(game.score);
    $("hud-best").textContent = "BEST " + s.hi;
    $("hud-coins").textContent = "● " + s.coins;

    const cIdx = game.ball.c;
    const colorPill = $("hud-color-pill");
    if (colorPill) {
      colorPill.style.borderColor = PJ.CONST.COLORS[cIdx];
      colorPill.textContent =
        PJ.CONST.COLOR_ICONS[cIdx] + " " + PJ.CONST.COLOR_NAMES[cIdx];
    }

    const shiftBtn = $("hud-shift-btn");
    const shiftCount = $("hud-shift-count");
    if (shiftBtn && shiftCount) {
      shiftBtn.disabled = gameState !== "play" || game.charges <= 0;
      shiftCount.textContent = game.charges + "/" + PJ.CONST.MAX_PRISM_CHARGES;
      shiftBtn.style.borderColor =
        game.charges > 0 ? PJ.CONST.COLORS[(cIdx + 1) % 4] : "";
    }

    const hint = $("hud-hint");
    if (hint) {
      if (gameState === "ready") {
        hint.classList.add("on");
        hint.innerHTML = game.tutorialMode
          ? "TUTORIAL 1/3 · TAP, CLICK OR SPACE TO JUMP"
          : "TAP · CLICK · SPACE TO JUMP<br><small>SHIFT / E / BUTTON = PRISM SHIFT</small>";
      } else if (game.tutorialMode && game.tutorialStep === 1) {
        hint.classList.add("on");
        hint.textContent =
          "TUTORIAL 2/3 · PASS THROUGH MATCHING " +
          PJ.CONST.COLOR_ICONS[cIdx] +
          " " +
          PJ.CONST.COLOR_NAMES[cIdx].toUpperCase();
      } else if (game.tutorialMode && game.tutorialStep === 2) {
        hint.classList.add("on");
        hint.textContent = "TUTORIAL 3/3 · GRAB COLOR PRISMS OR USE SHIFT!";
      } else {
        hint.classList.remove("on");
      }
    }

    syncHudDynamic(game);
  }

  function refreshMenu() {
    const s = PJ.Save.get();
    const xpNeeded = PJ.CONST.xpForLevel(s.level);
    $("menu-level").textContent =
      "Lv." + s.level + " · " + PJ.CONST.rankForLevel(s.level);
    $("menu-best").textContent = "Best " + s.hi;
    $("menu-coins").textContent = "● " + s.coins;
    $("menu-xp-fill").style.inlineSize =
      Math.min(100, Math.round((s.xp / xpNeeded) * 100)) + "%";

    const badges = PJ.Retention.hasUnclaimedBadges();
    $("badge-daily").hidden = !badges.daily;
    $("badge-missions").hidden = !badges.missions;
  }

  function openSkinStore() {
    const s = PJ.Save.get();
    if (!selectedSkinId) selectedSkinId = s.skin;
    $("skins-coins").textContent = "● " + s.coins + " coins";

    const grid = $("skin-grid");
    const trialSkin = PJ.Game.getTrialSkin();
    grid.innerHTML = PJ.CONST.SKINS.map((sk) => {
      const owned = s.owned.includes(sk.id);
      const equipped = s.skin === sk.id;
      const isTrial = trialSkin === sk.id;
      const cls = ["skin-card"];
      if (equipped) cls.push("equipped");
      if (isTrial) cls.push("trial");
      if (sk.id === selectedSkinId) cls.push("selected");
      if (!owned && !isTrial) cls.push("locked");
      const status = equipped
        ? "Equipped"
        : isTrial
          ? "Trial (1 Run)"
          : owned
            ? "Owned"
            : "● " + sk.price;
      return (
        '<button type="button" class="' +
        cls.join(" ") +
        '" data-skin="' +
        sk.id +
        '" aria-pressed="' +
        (equipped ? "true" : "false") +
        '">' +
        '<canvas width="64" height="64" aria-hidden="true"></canvas>' +
        '<span class="skin-name">' +
        sk.name +
        "</span>" +
        '<span class="skin-status">' +
        status +
        "</span></button>"
      );
    }).join("");

    const cards = grid.querySelectorAll(".skin-card");
    cards.forEach((btn, idx) => {
      const cv = btn.querySelector("canvas");
      const sk = PJ.CONST.SKINS[idx];
      if (cv && sk) {
        PJ.Renderer.drawBall(
          cv.getContext("2d"),
          32,
          32,
          13,
          idx % 4,
          sk.id,
          0.4,
          s.settings.symbols,
        );
      }
    });

    renderSelectedSkinPreview();
    showScreen("skins");
  }

  function renderSelectedSkinPreview() {
    const s = PJ.Save.get();
    const sk =
      PJ.CONST.SKINS.find((item) => item.id === selectedSkinId) ||
      PJ.CONST.SKINS[0];
    const owned = s.owned.includes(sk.id);
    const equipped = s.skin === sk.id;
    const isTrial = PJ.Game.getTrialSkin() === sk.id;

    $("preview-name").textContent = sk.name;
    $("preview-desc").textContent = sk.desc;

    const pCanvas = $("skin-preview-canvas");
    if (pCanvas) {
      const pCtx = pCanvas.getContext("2d");
      pCtx.clearRect(0, 0, pCanvas.width, pCanvas.height);
      const colIdx = PJ.CONST.SKINS.indexOf(sk) % 4;
      PJ.Renderer.drawBall(
        pCtx,
        36,
        36,
        16,
        colIdx,
        sk.id,
        0.7,
        s.settings.symbols,
      );
    }

    const actionBtn = $("skin-action-btn");
    const trialBtn = $("skin-trial-btn");

    if (equipped) {
      actionBtn.textContent = "EQUIPPED";
      actionBtn.disabled = true;
      actionBtn.className = "btn alt compact";
    } else if (owned) {
      actionBtn.textContent = "EQUIP SKIN";
      actionBtn.disabled = false;
      actionBtn.className = "btn cyan compact";
    } else {
      actionBtn.textContent = "BUY · ● " + sk.price;
      actionBtn.disabled = false;
      actionBtn.className = "btn gold compact";
    }

    const showTrial = !owned && !isTrial && PJ.Ads && PJ.Ads.canRewarded();
    trialBtn.hidden = !showTrial;
    if (showTrial) {
      trialBtn.textContent = "TRY 1 RUN · AD";
    }
  }

  function openConfirmDialog(title, body, confirmLabel, isDanger, onConfirm) {
    const dlg = $("dlg-confirm");
    if (!dlg || typeof dlg.showModal !== "function") {
      onConfirm();
      return;
    }
    $("dlg-confirm-title").textContent = title;
    $("dlg-confirm-body").textContent = body;
    const okBtn = $("dlg-confirm-ok");
    okBtn.textContent = confirmLabel || "Confirm";
    okBtn.className = isDanger ? "btn danger" : "btn gold";
    pendingConfirmAction = onConfirm;
    dlg.returnValue = "";
    dlg.showModal();
  }

  function handleSkinAction() {
    const s = PJ.Save.get();
    const sk = PJ.CONST.SKINS.find((item) => item.id === selectedSkinId);
    if (!sk) return;

    if (s.owned.includes(sk.id)) {
      s.skin = sk.id;
      PJ.Save.save();
      PJ.Audio.play("click");
      openSkinStore();
      return;
    }

    if (s.coins < sk.price) {
      toast("Need " + (sk.price - s.coins) + " more coins for " + sk.name);
      return;
    }

    openConfirmDialog(
      "Unlock " + sk.name + "?",
      "Spend " +
        sk.price +
        " virtual coins to permanently unlock and equip " +
        sk.name +
        "?",
      "Unlock (● " + sk.price + ")",
      false,
      () => {
        const latest = PJ.Save.get();
        if (latest.owned.includes(sk.id) || latest.coins < sk.price) return;
        latest.coins -= sk.price;
        latest.owned.push(sk.id);
        latest.skin = sk.id;
        PJ.Retention.checkAchievements({ score: 0, obstacles: 0, maxCombo: 1 });
        PJ.Save.save();
        PJ.Audio.play("buy");
        toast(sk.name + " unlocked!");
        openSkinStore();
      },
    );
  }

  function handleSkinTrialAd() {
    const sk = PJ.CONST.SKINS.find((item) => item.id === selectedSkinId);
    if (!sk || !PJ.Ads.canRewarded()) return;
    PJ.Ads.showRewarded(
      "trialSkin",
      () => {
        PJ.Game.setTrialSkin(sk.id);
        toast(sk.name + " unlocked for your next run!");
        openSkinStore();
      },
      () => toast("Rewarded ad unavailable right now"),
    );
  }

  function openDailyRewards() {
    const info = PJ.Retention.getDailyRewardState();
    const grid = $("daily-grid");
    grid.innerHTML = info.rewards
      .map((r, idx) => {
        const claimed =
          idx < info.activeDayIndex ||
          (info.claimedToday && idx === info.activeDayIndex);
        const current = idx === info.activeDayIndex && !info.claimedToday;
        const cls = ["day-tile"];
        if (idx === 6) cls.push("day7");
        if (claimed) cls.push("claimed");
        if (current) cls.push("current");
        return (
          '<div class="' +
          cls.join(" ") +
          '">' +
          "<small>" +
          r.label +
          "</small>" +
          "<strong>● " +
          r.coins +
          "</strong>" +
          "<small>" +
          (claimed ? "Claimed ✓" : current ? "Ready!" : "+" + r.xp + " XP") +
          "</small></div>"
        );
      })
      .join("");

    const claimBtn = $("daily-claim-btn");
    claimBtn.hidden = !info.canClaimToday;
    if (info.canClaimToday) {
      const r = info.rewards[info.activeDayIndex];
      claimBtn.textContent =
        "CLAIM " + r.label.toUpperCase() + " (● " + r.coins + ")";
    }

    const bonusBtn = $("daily-ad-btn");
    const showAdBonus = info.canAdBonusToday && PJ.Ads && PJ.Ads.canRewarded();
    bonusBtn.hidden = !showAdBonus;
    if (showAdBonus) {
      const r = info.rewards[info.activeDayIndex];
      bonusBtn.textContent = "CLAIM EXTRA ● " + r.coins + " · WATCH AD";
    }

    $("daily-sub").textContent = info.claimedToday
      ? "Today’s reward claimed! Come back tomorrow to keep your streak."
      : "Claim Day " +
        (info.activeDayIndex + 1) +
        " bonus to keep your 7-day streak!";

    showScreen("daily");
  }

  function openMissions() {
    const data = PJ.Retention.getMissionTemplates();
    const list = $("missions-list");
    const rows = data.daily.map((m) => {
      const pct = Math.min(100, Math.round((m.progress / m.target) * 100));
      return (
        '<div class="mission-row' +
        (m.complete ? " done" : "") +
        '">' +
        '<div class="mission-meta">' +
        "<strong>" +
        m.tpl.title +
        " · " +
        m.progress +
        "/" +
        m.target +
        "</strong>" +
        "<small>" +
        m.tpl.desc +
        " (Reward: ● " +
        m.tpl.rewardCoins +
        " + " +
        m.tpl.rewardXp +
        " XP)</small>" +
        '<div class="prog-track"><div class="prog-fill" style="inline-size:' +
        pct +
        '%"></div></div></div>' +
        (m.claimed
          ? '<span class="coin-tag">Claimed ✓</span>'
          : m.complete
            ? '<button type="button" class="btn gold compact" data-claim-daily="' +
              m.index +
              '">Claim</button>'
            : '<span class="sub">' + pct + "%</span>") +
        "</div>"
      );
    });

    if (data.weekly) {
      const w = data.weekly;
      const pct = Math.min(100, Math.round((w.progress / w.target) * 100));
      rows.push(
        '<div class="mission-row' +
          (w.complete ? " done" : "") +
          '">' +
          '<div class="mission-meta">' +
          "<strong>WEEKLY: " +
          w.tpl.title +
          " · " +
          w.progress +
          "/" +
          w.target +
          "</strong>" +
          "<small>" +
          w.tpl.desc +
          " (Reward: ● " +
          w.tpl.rewardCoins +
          " + " +
          w.tpl.rewardXp +
          " XP)</small>" +
          '<div class="prog-track"><div class="prog-fill" style="inline-size:' +
          pct +
          '%"></div></div></div>' +
          (w.claimed
            ? '<span class="coin-tag">Claimed ✓</span>'
            : w.complete
              ? '<button type="button" class="btn gold compact" data-claim-weekly="1">Claim</button>'
              : '<span class="sub">' + pct + "%</span>") +
          "</div>",
      );
    }

    list.innerHTML = rows.join("");
    showScreen("missions");
  }

  function openAwards(tab) {
    if (tab) awardsTab = tab;
    $("tab-ach").setAttribute(
      "aria-selected",
      awardsTab === "ach" ? "true" : "false",
    );
    $("tab-stats").setAttribute(
      "aria-selected",
      awardsTab === "stats" ? "true" : "false",
    );

    const container = $("awards-body");
    const s = PJ.Save.get();
    if (awardsTab === "ach") {
      container.innerHTML = PJ.CONST.ACHIEVEMENTS.map((a) => {
        const unlocked = Boolean(s.ach[a.id]);
        return (
          '<div class="ach-row' +
          (unlocked ? " done" : "") +
          '">' +
          '<div class="mission-meta"><strong>' +
          a.name +
          "</strong><small>" +
          a.desc +
          " (Reward: ● " +
          a.reward +
          ")</small></div>" +
          "<span>" +
          (unlocked ? "✓" : "🔒") +
          "</span></div>"
        );
      }).join("");
    } else {
      const sum = PJ.Analytics.getSummary();
      const rows = [
        ["Games Played", sum.games],
        ["Highest Score", sum.highScore],
        ["Average Score", sum.avgScore],
        ["Avg Run Duration", sum.avgSessionSec + "s"],
        ["Obstacles Cleared", sum.obstaclesCleared],
        ["Obstacle Clear Rate", sum.obstacleClearRate + "%"],
        ["Perfect Passes", sum.perfectPasses],
        ["Best Combo Multiplier", "x" + sum.bestCombo],
        ["Tutorial Completed", sum.tutorialDone ? "Yes" : "No"],
        [
          "Active Platform",
          PJ.Ads.getPlatformName() + " (" + PJ.Ads.getEnvironment() + ")",
        ],
        [
          "Ad Requests / Completed / Failed",
          sum.adRequests + " / " + sum.adCompletions + " / " + sum.adFailures,
        ],
        ["Rewarded Ads Used", sum.totalRewarded],
      ];
      container.innerHTML = rows
        .map(
          (r) =>
            '<div class="ach-row"><span class="sub">' +
            r[0] +
            "</span><strong>" +
            r[1] +
            "</strong></div>",
        )
        .join("");
    }
    showScreen("awards");
  }

  function refreshSettingsUI() {
    const s = PJ.Save.get().settings;
    $("btn-snd").textContent = "Sound Effects: " + (s.snd ? "ON" : "OFF");
    $("btn-music").textContent = "Synth Music: " + (s.music ? "ON" : "OFF");
    $("btn-vib").textContent = "Vibration: " + (s.vib ? "ON" : "OFF");
    $("btn-low").textContent = "Low Graphics Mode: " + (s.low ? "ON" : "OFF");
    $("btn-sym").textContent =
      "Colorblind Symbols: " + (s.symbols ? "ON" : "OFF");
  }

  function showGameOver(game) {
    const s = PJ.Save.get();
    setHudVisible(false);
    PJ.Ads.noteRunCompleted();

    $("over-score").textContent = String(game.score);
    $("over-newbest").hidden = !game.newBest;
    $("over-best").textContent = String(s.hi);
    $("over-coins").textContent = "+" + game.runCoins;
    $("over-combo").textContent = "x" + game.maxCombo;

    const canRevive = PJ.Ads.canRewarded() && !game.revived;
    const revBtn = $("btn-revive");
    revBtn.hidden = !canRevive;

    const canDouble =
      PJ.Ads.canRewarded() && !game.coinsDoubled && game.runCoins > 0;
    const dblBtn = $("btn-double-coins");
    dblBtn.hidden = !canDouble;
    if (canDouble) {
      dblBtn.textContent = "2X COINS (+" + game.runCoins + ") · WATCH AD";
    }

    showScreen("over");
  }

  function toggleFullscreen() {
    const d = document;
    const el = d.documentElement;
    try {
      if (d.fullscreenElement || d.webkitFullscreenElement) {
        const exit = d.exitFullscreen || d.webkitExitFullscreen;
        if (exit) exit.call(d);
      } else {
        const req = el.requestFullscreen || el.webkitRequestFullscreen;
        if (req) req.call(el);
      }
    } catch (_e) {
      // Ignore fullscreen denial on restricted iframes
    }
  }

  function afterPotentialMidgame(next) {
    const g = PJ.Game.getGame();
    const lastScore = g ? g.score : 0;
    PJ.Ads.showMidgame(lastScore, next);
  }

  function handleAction(action, target) {
    switch (action) {
      case "skip-splash":
        if (currentScreen === "splash") {
          global.clearTimeout(splashTimer);
          PJ.Game.goMenu();
        }
        break;
      case "play":
        PJ.Game.startRun(false);
        break;
      case "restart":
        afterPotentialMidgame(() => PJ.Game.startRun(false));
        break;
      case "menu":
        if (currentScreen === "over" || currentScreen === "pause") {
          afterPotentialMidgame(() => PJ.Game.goMenu());
        } else {
          PJ.Game.goMenu();
        }
        break;
      case "pause":
        PJ.Game.pause(true);
        break;
      case "resume":
        PJ.Game.resume();
        break;
      case "shift":
        PJ.Game.triggerShift();
        break;
      case "skins":
        openSkinStore();
        break;
      case "skin-action":
        handleSkinAction();
        break;
      case "skin-trial":
        handleSkinTrialAd();
        break;
      case "daily":
        openDailyRewards();
        break;
      case "daily-claim": {
        const rw = PJ.Retention.claimDailyReward();
        if (rw) {
          toast(rw.label + ": +" + rw.coins + " coins & +" + rw.xp + " XP!");
          openDailyRewards();
        }
        break;
      }
      case "daily-ad-bonus":
        PJ.Ads.showRewarded(
          "dailyBonus",
          () => {
            const rw = PJ.Retention.claimDailyAdBonus();
            if (rw) toast("Bonus Claimed: +" + rw.coins + " coins!");
            openDailyRewards();
          },
          () => toast("Rewarded ad unavailable right now"),
        );
        break;
      case "missions":
        openMissions();
        break;
      case "awards":
        openAwards("ach");
        break;
      case "tab-ach":
        openAwards("ach");
        break;
      case "tab-stats":
        openAwards("stats");
        break;
      case "settings":
        refreshSettingsUI();
        showScreen("settings");
        break;
      case "how":
        showScreen("how");
        break;
      case "tutorial":
        PJ.Game.startRun(true);
        break;
      case "revive":
        PJ.Ads.showRewarded(
          "revive",
          () => {
            const g = PJ.Game.getGame();
            if (PJ.Game.getState() === "over" && g && !g.revived) {
              PJ.Game.revive();
            }
          },
          () => toast("Rewarded ad unavailable right now"),
        );
        break;
      case "double-coins":
        PJ.Ads.showRewarded(
          "doubleCoins",
          () => {
            const bonus = PJ.Game.doubleRunCoins();
            if (bonus > 0) {
              toast("Coins Doubled! +" + bonus + " bonus coins");
              $("over-coins").textContent = "+" + PJ.Game.getGame().runCoins;
              $("btn-double-coins").hidden = true;
            }
          },
          () => toast("Rewarded ad unavailable right now"),
        );
        break;
      case "fs":
        toggleFullscreen();
        break;
      case "tsnd": {
        const st = PJ.Save.get().settings;
        st.snd = !st.snd;
        PJ.Save.save();
        PJ.Audio.refreshMute();
        refreshSettingsUI();
        PJ.Audio.play("click");
        break;
      }
      case "tmusic": {
        const st = PJ.Save.get().settings;
        st.music = !st.music;
        PJ.Save.save();
        PJ.Audio.refreshMute();
        refreshSettingsUI();
        break;
      }
      case "tvib": {
        const st = PJ.Save.get().settings;
        st.vib = !st.vib;
        PJ.Save.save();
        refreshSettingsUI();
        break;
      }
      case "tlow": {
        const st = PJ.Save.get().settings;
        st.low = !st.low;
        PJ.Save.save();
        PJ.Game.resize();
        refreshSettingsUI();
        break;
      }
      case "tsym": {
        const st = PJ.Save.get().settings;
        st.symbols = !st.symbols;
        PJ.Save.save();
        refreshSettingsUI();
        break;
      }
      case "reset":
        openConfirmDialog(
          "Reset All Progress?",
          "This clears your high score, virtual coins, unlocked skins, missions, and achievements on this device.",
          "Reset Data",
          true,
          () => {
            PJ.Save.reset();
            selectedSkinId = "classic";
            PJ.Game.setTrialSkin(null);
            PJ.Retention.ensureMissions();
            refreshSettingsUI();
            toast("Progress reset");
          },
        );
        break;
      default:
        if (target && target.dataset.claimDaily !== undefined) {
          const idx = Number(target.dataset.claimDaily);
          const tpl = PJ.Retention.claimDailyMission(idx);
          if (tpl) {
            toast("Claimed +" + tpl.rewardCoins + " coins!");
            openMissions();
          }
        } else if (target && target.dataset.claimWeekly) {
          const tpl = PJ.Retention.claimWeeklyChallenge();
          if (tpl) {
            toast("Weekly Claimed: +" + tpl.rewardCoins + " coins!");
            openMissions();
          }
        }
        break;
    }
  }

  function bindEvents() {
    // Fullscreen button visibility
    if (
      document.documentElement.requestFullscreen ||
      document.documentElement.webkitRequestFullscreen
    ) {
      document.querySelectorAll(".fs-btn").forEach((b) => {
        b.hidden = false;
      });
    }

    // Native confirm dialog close handler
    const dlg = $("dlg-confirm");
    if (dlg) {
      dlg.addEventListener("close", () => {
        const val = dlg.returnValue;
        dlg.returnValue = "";
        const act = pendingConfirmAction;
        pendingConfirmAction = null;
        if (val === "confirm" && typeof act === "function") {
          act();
        }
      });
    }

    // Delegated UI clicks
    document.addEventListener("click", (e) => {
      PJ.Audio.init();
      const skinBtn = e.target.closest("[data-skin]");
      if (skinBtn) {
        PJ.Audio.play("click");
        selectedSkinId = skinBtn.dataset.skin;
        document.querySelectorAll("#skin-grid .skin-card").forEach((card) => {
          card.classList.toggle(
            "selected",
            card.dataset.skin === selectedSkinId,
          );
        });
        renderSelectedSkinPreview();
        return;
      }
      const claimDailyBtn = e.target.closest("[data-claim-daily]");
      if (claimDailyBtn) {
        PJ.Audio.play("click");
        handleAction("claim-daily", claimDailyBtn);
        return;
      }
      const claimWeeklyBtn = e.target.closest("[data-claim-weekly]");
      if (claimWeeklyBtn) {
        PJ.Audio.play("click");
        handleAction("claim-weekly", claimWeeklyBtn);
        return;
      }
      const actBtn = e.target.closest("[data-a]");
      if (actBtn) {
        if (actBtn.dataset.a !== "skip-splash") PJ.Audio.play("click");
        handleAction(actBtn.dataset.a, actBtn);
      }
    });

    // Canvas primary touch/click jump & secondary click Prism Shift
    PJ.Game.canvas.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      PJ.Audio.init();
      if (e.button === 2) {
        PJ.Game.triggerShift();
      } else {
        PJ.Game.jump();
      }
    });

    // Keyboard controls
    document.addEventListener("keydown", (e) => {
      PJ.Audio.init();
      const gState = PJ.Game.getState();

      if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
        if (gState === "ready" || gState === "play") {
          e.preventDefault();
          if (!e.repeat) PJ.Game.jump();
          return;
        }
      }

      if (
        e.code === "ShiftLeft" ||
        e.code === "ShiftRight" ||
        e.code === "KeyE" ||
        e.code === "KeyC"
      ) {
        if (gState === "play") {
          e.preventDefault();
          if (!e.repeat) PJ.Game.triggerShift();
          return;
        }
      }

      if (e.code === "KeyP" || e.code === "Escape") {
        const openDlg = document.querySelector("dialog[open]");
        if (openDlg) return; // Let native dialog handle Esc
        if (gState === "play" || gState === "ready") {
          e.preventDefault();
          PJ.Game.pause(true);
          return;
        }
        if (gState === "paused") {
          e.preventDefault();
          PJ.Game.resume();
          return;
        }
      }

      if (e.code === "KeyR" && !e.repeat) {
        if (gState === "over" || gState === "paused") {
          e.preventDefault();
          afterPotentialMidgame(() => PJ.Game.startRun(false));
        }
      }
    });

    document.addEventListener("keyup", (e) => {
      const gState = PJ.Game.getState();
      if (e.code === "Space" && (gState === "ready" || gState === "play")) {
        e.preventDefault();
      }
    });

    ["gesturestart", "gesturechange", "dblclick", "contextmenu"].forEach(
      (ev) => {
        document.addEventListener(ev, (e) => {
          if (e.target === PJ.Game.canvas || ev !== "contextmenu") {
            e.preventDefault();
          }
        });
      },
    );

    global.addEventListener("resize", PJ.Game.resize);
    global.addEventListener("orientationchange", PJ.Game.resize);

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        PJ.Audio.setTabHidden(true);
        const st = PJ.Game.getState();
        if (st === "play" || st === "ready") {
          PJ.Game.pause(true);
        }
        PJ.Save.save();
      } else {
        PJ.Audio.setTabHidden(false);
      }
    });

    global.addEventListener("pagehide", PJ.Save.save);
  }

  async function boot() {
    PJ.Save.load();
    PJ.Retention.ensureMissions();
    PJ.Game.resize();
    bindEvents();
    PJ.Game.startLoop();

    const loadFill = $("splash-fill");
    if (loadFill) loadFill.style.inlineSize = "38%";

    if (PJ.Ads) PJ.Ads.loadingStart();
    if (PJ.Ads) {
      await Promise.race([
        PJ.Ads.init(),
        new Promise((r) => global.setTimeout(r, 1500)),
      ]);
      PJ.Ads.loadingStop();
    }

    if (loadFill) loadFill.style.inlineSize = "100%";

    if (PJ.Save.wasCorruptedRecovered()) {
      toast("Corrupted save data detected — recovered safely.");
    }

    refreshMenu();
    splashTimer = global.setTimeout(() => {
      if (PJ.Game.getState() === "splash") {
        PJ.Game.goMenu();
      }
    }, 900);
  }

  PJ.UI = {
    toast,
    showZoneBanner,
    showScreen,
    setHudVisible,
    pulseScore,
    syncHud,
    syncHudDynamic,
    refreshMenu,
    showGameOver,
    boot,
  };

  boot();
})(window);
