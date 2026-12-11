const player = document.getElementById("player");
const bar = document.getElementById("bar");
const scoreDisplay = document.getElementById("score");
const speedVal = document.getElementById("speedVal");
const gameOverScreen = document.getElementById("gameOver");
const finalScore = document.getElementById("finalScore");
const restartBtn = document.getElementById("restartBtn");
const jumpBtn = document.getElementById("jumpBtn");
const gameContainer = document.getElementById("game");

const soundToggleBtn = document.getElementById("soundToggleBtn");
const soundOnIcon = ƒdocument.getElementById("soundOnIcon");
const soundOffIcon = document.getElementById("soundOffIcon");

const statHighScore = document.getElementById("statHighScore");
const statTotalRuns = document.getElementById("statTotalRuns");
const statAvgScore = document.getElementById("statAvgScore");

const difficultyBtns = document.querySelectorAll(".difficulty-btn");

const particleCanvas = document.getElementById("particleCanvas");
const ctx = particleCanvas.getContext("2d");

let gameRunning = false;
let score = 0;
let scoreAwardedForCurrentPass = false;

let playerY = 0;
let playerYVelocity = 0;
let gravity = 0;
let jumpVelocity = 0;
let isJumping = false;
const jumpDuration = 0.6;

let obstaclePct = 100;
let baseObstacleSpeed = 60;
let currentObstacleSpeed = baseObstacleSpeed;

const difficultySettings = {
  easy: { baseSpeedPct: 55, speedUpPerPoint: 4 },
  medium: { baseSpeedPct: 75, speedUpPerPoint: 6 },
  hard: { baseSpeedPct: 95, speedUpPerPoint: 9 },
};

const limboStore =
  window.PJShared && window.PJShared.Storage
    ? window.PJShared.Storage.createStore({
        slug: "pj-limbo",
        version: 1,
        defaultState: () => ({
          difficulty: "easy",
          muted: false,
          highScores: { easy: 0, medium: 0, hard: 0 },
          totalRuns: 0,
          totalScore: 0,
        }),
        sanitize: (raw) => {
          const diffs = new Set(["easy", "medium", "hard"]);
          const hs =
            raw.highScores && typeof raw.highScores === "object"
              ? raw.highScores
              : {};
          return {
            difficulty: diffs.has(raw.difficulty) ? raw.difficulty : "easy",
            muted: Boolean(raw.muted),
            highScores: {
              easy: Math.max(0, Number(hs.easy) || 0),
              medium: Math.max(0, Number(hs.medium) || 0),
              hard: Math.max(0, Number(hs.hard) || 0),
            },
            totalRuns: Math.max(0, Number(raw.totalRuns) || 0),
            totalScore: Math.max(0, Number(raw.totalScore) || 0),
          };
        },
      })
    : null;

if (limboStore) {
  limboStore.migrateLegacyKey("limbo_difficulty", (_legacy, st) => {
    try {
      return {
        difficulty: localStorage.getItem("limbo_difficulty") || st.difficulty,
        muted: localStorage.getItem("limbo_muted") === "true",
        highScores: {
          easy:
            parseInt(localStorage.getItem("limbo_highscore_easy") || "0", 10) ||
            0,
          medium:
            parseInt(
              localStorage.getItem("limbo_highscore_medium") || "0",
              10,
            ) || 0,
          hard:
            parseInt(localStorage.getItem("limbo_highscore_hard") || "0", 10) ||
            0,
        },
        totalRuns:
          parseInt(localStorage.getItem("limbo_total_runs") || "0", 10) || 0,
        totalScore:
          parseInt(localStorage.getItem("limbo_total_score") || "0", 10) || 0,
      };
    } catch (_e) {
      return st;
    }
  });
}

let currentDifficulty = limboStore
  ? limboStore.get().difficulty
  : localStorage.getItem("limbo_difficulty") || "easy";

let audioCtx = null;
let soundMuted = limboStore
  ? limboStore.get().muted
  : localStorage.getItem("limbo_muted") === "true";

let particles = [];
let lastTime = 0;

function initAudioContext() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume();
  }
}

function playSound(type) {
  if (soundMuted) return;
  initAudioContext();
  if (!audioCtx) return;

  const now = audioCtx.currentTime;
  switch (type) {
    case "jump": {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);

      osc.type = "sine";
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.exponentialRampToValueAtTime(700, now + 0.15);

      gain.gain.setValueAtTime(0.12, now);
      gain.gain.linearRampToValueAtTime(0.001, now + 0.15);

      osc.start(now);
      osc.stop(now + 0.15);
      break;
    }
    case "point": {
      const notes = [523.25, 659.25];
      notes.forEach((freq, idx) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);

        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.07);

        gain.gain.setValueAtTime(0.08, now + idx * 0.07);
        gain.gain.linearRampToValueAtTime(0.001, now + idx * 0.07 + 0.08);

        osc.start(now + idx * 0.07);
        osc.stop(now + idx * 0.07 + 0.08);
      });
      break;
    }
    case "gameover": {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);

      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.linearRampToValueAtTime(50, now + 0.55);

      gain.gain.setValueAtTime(0.18, now);
      gain.gain.linearRampToValueAtTime(0.001, now + 0.55);

      osc.start(now);
      osc.stop(now + 0.55);
      break;
    }
    case "click": {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);

      osc.type = "sine";
      osc.frequency.setValueAtTime(550, now);
      osc.frequency.exponentialRampToValueAtTime(250, now + 0.04);

      gain.gain.setValueAtTime(0.06, now);
      gain.gain.linearRampToValueAtTime(0.001, now + 0.04);

      osc.start(now);
      osc.stop(now + 0.04);
      break;
    }
  }
}

function updatePhysicsSettings() {
  const containerHeight = gameContainer.clientHeight || 280;
  const maxJumpHeight = containerHeight * 0.52;

  gravity = (8 * maxJumpHeight) / (jumpDuration * jumpDuration);
  jumpVelocity = (4 * maxJumpHeight) / jumpDuration;

  if (!isJumping) {
    playerY = 0;
    player.style.bottom = "0px";
  }
}

function resizeCanvas() {
  const rect = gameContainer.getBoundingClientRect();
  particleCanvas.width = rect.width;
  particleCanvas.height = rect.height;
  updatePhysicsSettings();
}

function spawnExplosion(x, y) {
  const colors = ["#00f0ff", "#bd00ff", "#ffffff", "#ffb700"];
  for (let i = 0; i < 28; i++) {
    particles.push({
      x: x,
      y: y,
      vx: (Math.random() - 0.5) * 8.5,
      vy: (Math.random() - 0.5) * 8.5 - 2,
      size: Math.random() * 3.5 + 1.5,
      color: colors[Math.floor(Math.random() * colors.length)],
      alpha: 1.0,
      decay: Math.random() * 0.02 + 0.015,
      glow: true,
    });
  }
}

function spawnJumpDust(x, y) {
  for (let i = 0; i < 6; i++) {
    particles.push({
      x: x,
      y: y,
      vx: (Math.random() - 0.5) * 3 - 0.8,
      vy: Math.random() * 1.5,
      size: Math.random() * 2 + 1,
      color: "rgba(0, 240, 255, 0.4)",
      alpha: 0.7,
      decay: 0.03,
      glow: false,
    });
  }
}

function spawnTrail(x, y) {
  particles.push({
    x: x,
    y: y,
    vx: -Math.random() * 1.5 - 0.5,
    vy: (Math.random() - 0.5) * 0.8,
    size: Math.random() * 2 + 0.8,
    color: "rgba(255, 183, 0, 0.7)",
    alpha: 0.6,
    decay: 0.05,
    glow: false,
  });
}

function updateParticles() {
  ctx.clearRect(0, 0, particleCanvas.width, particleCanvas.height);
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.alpha -= p.decay;

    if (p.alpha <= 0) {
      particles.splice(i, 1);
      continue;
    }

    ctx.save();
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = p.color;
    if (p.glow) {
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 8;
    }
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function loadStats() {
  const st = limboStore ? limboStore.get() : null;
  const highScore = st
    ? st.highScores[currentDifficulty] || 0
    : localStorage.getItem(`limbo_highscore_${currentDifficulty}`) || 0;
  const totalRuns = st
    ? st.totalRuns
    : localStorage.getItem("limbo_total_runs") || 0;
  const totalScore = st
    ? st.totalScore
    : localStorage.getItem("limbo_total_score") || 0;
  const avgScore = totalRuns > 0 ? (totalScore / totalRuns).toFixed(1) : "0.0";

  statHighScore.textContent = highScore;
  statTotalRuns.textContent = totalRuns;
  statAvgScore.textContent = avgScore;
}

function saveStats(finalScoreVal) {
  if (limboStore) {
    const st = limboStore.get();
    const currentHighScore = st.highScores[currentDifficulty] || 0;
    if (finalScoreVal > currentHighScore) {
      st.highScores[currentDifficulty] = finalScoreVal;
      const newHighscoreMsg = document.querySelector(".new-highscore-msg");
      if (newHighscoreMsg) newHighscoreMsg.classList.remove("d-none");
    }
    st.totalRuns += 1;
    st.totalScore += finalScoreVal;
    limboStore.save();
  } else {
    const currentHighScore = parseInt(
      localStorage.getItem(`limbo_highscore_${currentDifficulty}`) || 0,
    );

    if (finalScoreVal > currentHighScore) {
      localStorage.setItem(
        `limbo_highscore_${currentDifficulty}`,
        finalScoreVal,
      );
      const newHighscoreMsg = document.querySelector(".new-highscore-msg");
      if (newHighscoreMsg) newHighscoreMsg.classList.remove("d-none");
    }

    const totalRuns =
      parseInt(localStorage.getItem("limbo_total_runs") || 0) + 1;
    const totalScore =
      parseInt(localStorage.getItem("limbo_total_score") || 0) + finalScoreVal;

    localStorage.setItem("limbo_total_runs", totalRuns);
    localStorage.setItem("limbo_total_score", totalScore);
  }

  loadStats();
}

function updateSoundUI() {
  if (soundMuted) {
    soundOnIcon.classList.add("d-none");
    soundOffIcon.classList.remove("d-none");
  } else {
    soundOnIcon.classList.remove("d-none");
    soundOffIcon.classList.add("d-none");
  }
}

function jump() {
  if (!isJumping && gameRunning) {
    isJumping = true;
    playerYVelocity = jumpVelocity;
    playSound("jump");

    const playerRect = player.getBoundingClientRect();
    const containerRect = gameContainer.getBoundingClientRect();
    const px = playerRect.left - containerRect.left + playerRect.width / 2;
    const py = playerRect.bottom - containerRect.top;

    spawnJumpDust(px, py);
  }
}

function endGame() {
  gameRunning = false;
  gameOverScreen.classList.add("show");
  finalScore.textContent = score;
  playSound("gameover");
  saveStats(score);
}

function restartGame() {
  score = 0;
  scoreDisplay.textContent = 0;
  gameOverScreen.classList.remove("show");

  const newHighscoreMsg = document.querySelector(".new-highscore-msg");
  if (newHighscoreMsg) newHighscoreMsg.classList.add("d-none");

  const settings = difficultySettings[currentDifficulty];
  baseObstacleSpeed = settings.baseSpeedPct;
  currentObstacleSpeed = baseObstacleSpeed;
  speedVal.textContent = "1.00x";

  obstaclePct = 100;
  bar.style.left = "100%";

  playerY = 0;
  playerYVelocity = 0;
  player.style.bottom = "0px";
  isJumping = false;

  scoreAwardedForCurrentPass = false;
  gameRunning = true;
}

function checkCollisionsAndScores() {
  const playerRect = player.getBoundingClientRect();
  const barRect = bar.getBoundingClientRect();
  const containerRect = gameContainer.getBoundingClientRect();

  if (
    playerRect.right > barRect.left &&
    playerRect.left < barRect.right &&
    playerRect.bottom > barRect.top &&
    playerRect.top < barRect.bottom
  ) {
    const px = barRect.left - containerRect.left + barRect.width / 2;
    const py = barRect.top - containerRect.top;
    spawnExplosion(px, py);
    endGame();
    return;
  }

  if (barRect.left > playerRect.right) {
    scoreAwardedForCurrentPass = false;
  } else if (barRect.right < playerRect.left && !scoreAwardedForCurrentPass) {
    score++;
    scoreDisplay.textContent = score;
    scoreAwardedForCurrentPass = true;
    playSound("point");

    const speedInc = difficultySettings[currentDifficulty].speedUpPerPoint;
    currentObstacleSpeed = baseObstacleSpeed + score * speedInc;
    speedVal.textContent =
      (currentObstacleSpeed / baseObstacleSpeed).toFixed(2) + "x";
  }
}

function gameLoop(timestamp) {
  if (!lastTime) lastTime = timestamp;
  let dt = (timestamp - lastTime) / 1000;

  if (dt > 0.1) dt = 0.1;
  lastTime = timestamp;

  if (gameRunning) {
    obstaclePct -= currentObstacleSpeed * dt;
    if (obstaclePct < -12) {
      obstaclePct = 100;
    }
    bar.style.left = obstaclePct + "%";

    if (isJumping) {
      playerYVelocity -= gravity * dt;
      playerY += playerYVelocity * dt;

      if (playerY <= 0) {
        playerY = 0;
        playerYVelocity = 0;
        isJumping = false;

        const playerRect = player.getBoundingClientRect();
        const containerRect = gameContainer.getBoundingClientRect();
        const px = playerRect.left - containerRect.left + playerRect.width / 2;
        const py = playerRect.bottom - containerRect.top;
        spawnJumpDust(px, py);
      }
    }
    player.style.bottom = playerY + "px";

    checkCollisionsAndScores();

    if (isJumping) {
      const playerRect = player.getBoundingClientRect();
      const containerRect = gameContainer.getBoundingClientRect();
      const px = playerRect.left - containerRect.left + playerRect.width / 2;
      const py = playerRect.bottom - containerRect.top;
      spawnTrail(px, py);
    }
  }

  updateParticles();
  requestAnimationFrame(gameLoop);
}

function setupEventListeners() {
  jumpBtn.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    initAudioContext();
    jump();
  });

  restartBtn.addEventListener("click", () => {
    playSound("click");
    restartGame();
  });

  document.addEventListener("keydown", (e) => {
    if (e.code === "Space" || e.code === "ArrowUp") {
      e.preventDefault();
      initAudioContext();
      jump();
    }
  });

  soundToggleBtn.addEventListener("click", () => {
    initAudioContext();
    soundMuted = !soundMuted;
    if (limboStore) {
      limboStore.get().muted = soundMuted;
      limboStore.save();
    } else {
      localStorage.setItem("limbo_muted", soundMuted);
    }
    updateSoundUI();
    playSound("click");
  });

  difficultyBtns.forEach((btn) => {
    btn.addEventListener("click", (e) => {
      initAudioContext();

      difficultyBtns.forEach((b) => b.classList.remove("active"));
      const activeBtn = e.currentTarget;
      activeBtn.classList.add("active");

      currentDifficulty = activeBtn.dataset.difficulty;
      if (limboStore) {
        limboStore.get().difficulty = currentDifficulty;
        limboStore.save();
      } else {
        localStorage.setItem("limbo_difficulty", currentDifficulty);
      }

      playSound("click");
      restartGame();
      loadStats();
    });
  });

  window.addEventListener("resize", resizeCanvas);

  if (window.PJShared && window.PJShared.SDK) {
    window.PJShared.SDK.notifyParentReady("pj-limbo");
  }
  if (window.PJShared && window.PJShared.Core) {
    window.PJShared.Core.registerStopHandler(() => {
      gameRunning = false;
      if (audioCtx && audioCtx.state === "running" && audioCtx.suspend) {
        audioCtx.suspend().catch(() => {});
      }
    });
  }
}

function init() {
  difficultyBtns.forEach((btn) => {
    if (btn.dataset.difficulty === currentDifficulty) {
      btn.classList.add("active");
    } else {
      btn.classList.remove("active");
    }
  });

  updateSoundUI();
  resizeCanvas();
  setupEventListeners();
  loadStats();

  restartGame();

  requestAnimationFrame((time) => {
    lastTime = time;
    requestAnimationFrame(gameLoop);
  });
}

if (document.readyState === "loading") {
  window.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
