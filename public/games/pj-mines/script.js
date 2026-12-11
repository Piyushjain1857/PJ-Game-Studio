const SoundManager = {
  ctx: null,
  muted: false,

  init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  },

  playClick() {
    if (this.muted) return;
    this.init();
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.frequency.setValueAtTime(650, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(
      150,
      this.ctx.currentTime + 0.08,
    );

    gain.gain.setValueAtTime(0.06, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.08);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.08);
  },

  playSafe(clicks) {
    if (this.muted) return;
    this.init();
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    const baseFreq = 260 + clicks * 32;
    osc.type = "triangle";
    osc.frequency.setValueAtTime(baseFreq, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(
      baseFreq * 1.4,
      this.ctx.currentTime + 0.15,
    );

    gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.18);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.18);
  },

  playExplosion() {
    if (this.muted) return;
    this.init();

    const bufferSize = this.ctx.sampleRate * 0.45;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noiseSource = this.ctx.createBufferSource();
    noiseSource.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(320, this.ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(
      20,
      this.ctx.currentTime + 0.4,
    );

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.35, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.45);

    noiseSource.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    noiseSource.start();
    noiseSource.stop(this.ctx.currentTime + 0.45);
  },

  playCashout() {
    if (this.muted) return;
    this.init();

    const playNote = (freq, startTime, duration) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime + startTime);

      gain.gain.setValueAtTime(0, this.ctx.currentTime + startTime);
      gain.gain.linearRampToValueAtTime(
        0.12,
        this.ctx.currentTime + startTime + 0.03,
      );
      gain.gain.linearRampToValueAtTime(
        0,
        this.ctx.currentTime + startTime + duration,
      );

      osc.start(this.ctx.currentTime + startTime);
      osc.stop(this.ctx.currentTime + startTime + duration);
    };

    playNote(523.25, 0, 0.2);
    playNote(659.25, 0.08, 0.2);
    playNote(783.99, 0.16, 0.2);
    playNote(1046.5, 0.24, 0.35);
  },
};

let userBalance = parseFloat(localStorage.getItem("mines_balance")) || 1000.0;
let gameStats = JSON.parse(localStorage.getItem("mines_stats")) || {
  games: 0,
  wins: 0,
  losses: 0,
  profit: 0.0,
  streak: 0,
};
let recentBets = JSON.parse(localStorage.getItem("mines_history")) || [];

let gameActive = false;
let cells = [];
let mines = [];
let safeClicks = 0;
let stake = 0.0;
let numMines = 5;
let currentMultiplier = 1.0;

const BOMB_ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="bomb-svg" style="vertical-align: middle;"><circle cx="11" cy="13" r="5"/><path d="m16 9 2-2"/><path d="M14.3 5.3 17 8"/><path d="m22 2-3 3"/><path d="M18.5 4.5 20 6"/></svg>`;

const canvas = document.getElementById("effectsCanvas");
const ctx = canvas.getContext("2d");
let particles = [];
let animationFrameId = null;

class Particle {
  constructor(x, y, color, type) {
    this.x = x;
    this.y = y;
    this.color = color;
    this.type = type;

    if (type === "explosion") {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 8 + 2;
      this.vx = Math.cos(angle) * speed;
      this.vy = Math.sin(angle) * speed;
      this.size = Math.random() * 4 + 2;
      this.decay = Math.random() * 0.03 + 0.015;
    } else if (type === "star") {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 3 + 1;
      this.vx = Math.cos(angle) * speed;
      this.vy = Math.sin(angle) * speed;
      this.size = Math.random() * 3 + 1;
      this.decay = Math.random() * 0.05 + 0.03;
    } else {
      this.vx = Math.random() * 6 - 3;
      this.vy = -(Math.random() * 8 + 6);
      this.size = Math.random() * 6 + 4;
      this.decay = Math.random() * 0.02 + 0.01;
      this.rotation = Math.random() * 360;
      this.rotationSpeed = Math.random() * 10 - 5;
    }

    this.alpha = 1;
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;

    if (this.type === "confetti") {
      this.vy += 0.25;
      this.rotation += this.rotationSpeed;
    } else if (this.type === "explosion") {
      this.vx *= 0.95;
      this.vy *= 0.95;
    }

    this.alpha -= this.decay;
  }

  draw() {
    ctx.save();
    ctx.globalAlpha = this.alpha;
    ctx.fillStyle = this.color;

    if (this.type === "confetti") {
      ctx.translate(this.x, this.y);
      ctx.rotate((this.rotation * Math.PI) / 180);
      ctx.fillRect(-this.size / 2, -this.size / 2, this.size, this.size);
    } else {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function spawnExplosion(x, y) {
  const colors = ["#ff4b4b", "#ff8b3d", "#ffdd53", "#ffffff"];
  for (let i = 0; i < 50; i++) {
    const color = colors[Math.floor(Math.random() * colors.length)];
    particles.push(new Particle(x, y, color, "explosion"));
  }
}

function spawnStars(x, y) {
  const colors = ["#10b981", "#34d399", "#6ee7b7", "#ffffff"];
  for (let i = 0; i < 15; i++) {
    const color = colors[Math.floor(Math.random() * colors.length)];
    particles.push(new Particle(x, y, color, "star"));
  }
}

function spawnConfetti() {
  const colors = ["#7c3aed", "#10b981", "#fbbf24", "#ec4899", "#3b82f6"];
  const startPoints = [
    { x: canvas.width * 0.25, y: canvas.height },
    { x: canvas.width * 0.5, y: canvas.height },
    { x: canvas.width * 0.75, y: canvas.height },
  ];

  startPoints.forEach((point) => {
    for (let i = 0; i < 25; i++) {
      const color = colors[Math.floor(Math.random() * colors.length)];
      particles.push(new Particle(point.x, point.y - 10, color, "confetti"));
    }
  });
}

function particleLoop() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  particles = particles.filter((p) => p.alpha > 0);
  particles.forEach((p) => {
    p.update();
    p.draw();
  });

  animationFrameId = requestAnimationFrame(particleLoop);
}

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  canvas.width = rect.width;
  canvas.height = rect.height;
}

function getMultiplier(M, k) {
  if (k === 0) return 1.0;
  let p = 1.0;
  for (let i = 0; i < k; i++) {
    p *= (25 - M - i) / (25 - i);
  }
  const houseEdgeFactor = 0.99;
  return Math.max(1.01, Math.round((houseEdgeFactor / p) * 100) / 100);
}

const grid = document.getElementById("grid");
const startBtn = document.getElementById("startBtn");
const cashoutBtn = document.getElementById("cashoutBtn");
const multiplierDisplay = document.getElementById("multiplier");
const nextMultiplierDisplay = document.getElementById("nextMultiplier");
const winningsDisplay = document.getElementById("winnings");
const balanceDisplay = document.getElementById("userBalance");
const refillBtn = document.getElementById("refillBtn");
const minesSlider = document.getElementById("minesCount");
const minesBadge = document.getElementById("minesBadge");
const gameStatusBanner = document.getElementById("gameStatusBanner");
const statusText = document.getElementById("statusText");
const soundToggle = document.getElementById("soundToggle");
const soundIcon = document.getElementById("soundIcon");
const stakeInput = document.getElementById("stakeAmount");

const statsGamesEl = document.getElementById("statsGames");
const statsProfitEl = document.getElementById("statsProfit");
const statsWinrateEl = document.getElementById("statsWinrate");
const statsStreakEl = document.getElementById("statsStreak");
const historyLogEl = document.getElementById("historyLog");

document.addEventListener("DOMContentLoaded", () => {
  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);
  particleLoop();

  updateBalanceUI();
  updateStatsUI();
  renderHistory();
  updatePreviews();

  startBtn.addEventListener("click", startGame);
  cashoutBtn.addEventListener("click", cashOut);
  refillBtn.addEventListener("click", refillBalance);

  minesSlider.addEventListener("input", () => {
    numMines = parseInt(minesSlider.value);
    minesBadge.textContent = `${numMines} ${numMines === 1 ? "Mine" : "Mines"}`;
    updatePreviews();
    SoundManager.playClick();
  });

  soundToggle.addEventListener("click", () => {
    SoundManager.muted = !SoundManager.muted;
    if (SoundManager.muted) {
      soundIcon.textContent = "🔇";
    } else {
      soundIcon.textContent = "🔊";
      SoundManager.playClick();
    }
  });

  stakeInput.addEventListener("change", () => {
    let val = parseFloat(stakeInput.value) || 10;
    if (val < 1) val = 1;
    if (val > userBalance) val = userBalance;
    stakeInput.value = val.toFixed(2);
  });
});

window.adjustStake = function (type) {
  SoundManager.playClick();
  let val = parseFloat(stakeInput.value) || 10.0;
  if (type === "half") {
    val = Math.max(1, Math.round((val / 2) * 100) / 100);
  } else if (type === "double") {
    val = Math.min(userBalance, Math.round(val * 2 * 100) / 100);
  } else if (type === "max") {
    val = Math.round(userBalance * 100) / 100;
  }
  stakeInput.value = val.toFixed(2);
  updatePreviews();
};

function updatePreviews() {
  numMines = parseInt(minesSlider.value);
  const currentMult = getMultiplier(numMines, safeClicks);
  const nextMult = getMultiplier(numMines, safeClicks + 1);

  multiplierDisplay.textContent = currentMult.toFixed(2) + "x";
  nextMultiplierDisplay.textContent = nextMult.toFixed(2) + "x";

  const currentStake = parseFloat(stakeInput.value) || 0;
  winningsDisplay.textContent = (currentStake * currentMult).toFixed(2);
}

function updateBalanceUI() {
  balanceDisplay.textContent = userBalance.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  localStorage.setItem("mines_balance", userBalance);
}

function updateStatsUI() {
  statsGamesEl.textContent = gameStats.games;
  statsProfitEl.textContent =
    (gameStats.profit >= 0 ? "+" : "") +
    "$" +
    gameStats.profit.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  if (gameStats.profit > 0) {
    statsProfitEl.className = "stats-value text-success";
  } else if (gameStats.profit < 0) {
    statsProfitEl.className = "stats-value text-danger";
  } else {
    statsProfitEl.className = "stats-value";
  }

  const rate =
    gameStats.games > 0
      ? Math.round((gameStats.wins / gameStats.games) * 100)
      : 0;
  statsWinrateEl.textContent = rate + "%";
  statsStreakEl.textContent = gameStats.streak;

  localStorage.setItem("mines_stats", JSON.stringify(gameStats));
}

function refillBalance() {
  SoundManager.playClick();
  userBalance = 1000.0;
  updateBalanceUI();
  showBanner("Balance refilled with $1,000.00 free play credit!", "success");
}

function startGame() {
  stake = parseFloat(stakeInput.value) || 10.0;
  numMines = parseInt(minesSlider.value);

  if (isNaN(stake) || stake < 1) {
    showBanner("Stake amount must be at least $1.00", "danger");
    return;
  }
  if (stake > userBalance) {
    showBanner("Insufficient balance to place bet", "danger");
    return;
  }

  SoundManager.playClick();

  gameActive = true;
  safeClicks = 0;
  mines = [];
  cells = [];
  grid.innerHTML = "";

  userBalance -= stake;
  updateBalanceUI();

  while (mines.length < numMines) {
    const randIndex = Math.floor(Math.random() * 25);
    if (!mines.includes(randIndex)) {
      mines.push(randIndex);
    }
  }

  for (let i = 0; i < 25; i++) {
    const cell = document.createElement("div");
    cell.classList.add("cell");
    cell.innerHTML = `
      <div class="cell-inner">
        <div class="cell-front"></div>
        <div class="cell-back"></div>
      </div>
    `;

    cell.addEventListener("click", () => handleCellClick(cell, i));
    grid.appendChild(cell);
    cells.push(cell);
  }

  toggleInputs(true);
  updatePreviews();
  showBanner("Game active! Select grid tiles to find gems.", "info");
}

function handleCellClick(cellElement, index) {
  if (!gameActive) return;

  if (cellElement.classList.contains("flipped")) return;

  const inner = cellElement.querySelector(".cell-inner");
  const back = cellElement.querySelector(".cell-back");

  const rect = cellElement.getBoundingClientRect();
  const canvasRect = canvas.getBoundingClientRect();
  const particleX = rect.left - canvasRect.left + rect.width / 2;
  const particleY = rect.top - canvasRect.top + rect.height / 2;

  if (mines.includes(index)) {
    cellElement.classList.add("flipped");
    back.classList.add("mine-back");
    back.innerHTML = BOMB_ICON_SVG;

    SoundManager.playExplosion();
    spawnExplosion(particleX, particleY);

    const gameBoard = document.querySelector(".game-board-panel");
    gameBoard.classList.add("shake");
    setTimeout(() => gameBoard.classList.remove("shake"), 500);

    gameOver();
  } else {
    safeClicks++;
    cellElement.classList.add("flipped");
    back.classList.add("safe-back");
    back.innerHTML = '<i class="bi bi-gem"></i>';

    SoundManager.playSafe(safeClicks);
    spawnStars(particleX, particleY);

    updatePreviews();

    cashoutBtn.disabled = false;

    const maxSafeClicks = 25 - numMines;
    if (safeClicks === maxSafeClicks) {
      cashOut();
    }
  }
}

function cashOut() {
  if (!gameActive) return;

  const finalMultiplier = getMultiplier(numMines, safeClicks);
  const winProfit = stake * finalMultiplier;

  userBalance += winProfit;
  updateBalanceUI();

  const netProfit = winProfit - stake;
  gameStats.games++;
  gameStats.wins++;
  gameStats.profit += netProfit;
  gameStats.streak++;
  updateStatsUI();

  SoundManager.playCashout();
  spawnConfetti();

  addHistoryEntry(finalMultiplier, winProfit, "Win");

  showBanner(
    `Cashed Out! Won $${winProfit.toFixed(2)} (${finalMultiplier.toFixed(2)}x)`,
    "success",
  );

  endGameSession();
}

function gameOver() {
  gameStats.games++;
  gameStats.losses++;
  gameStats.profit -= stake;
  gameStats.streak = 0;
  updateStatsUI();

  addHistoryEntry(0.0, 0.0, "Loss");

  showBanner(`Boom! Clicked a mine. Lost -$${stake.toFixed(2)}`, "danger");

  endGameSession();
}

function endGameSession() {
  gameActive = false;
  toggleInputs(false);
  revealRemainingMines();
}

function revealRemainingMines() {
  mines.forEach((index) => {
    const cell = cells[index];
    if (!cell.classList.contains("flipped")) {
      cell.classList.add("flipped");
      const back = cell.querySelector(".cell-back");
      back.classList.add("mine-reveal-only-back");
      back.classList.add("text-danger");
      back.innerHTML = BOMB_ICON_SVG;
    }
  });

  cells.forEach((cell, idx) => {
    if (!cell.classList.contains("flipped")) {
      cell.classList.add("flipped");
      cell.classList.add("disabled");
      const back = cell.querySelector(".cell-back");
      back.style.background = "rgba(20, 22, 37, 0.4)";
      back.style.border = "1px solid rgba(255,255,255,0.02)";
      back.innerHTML =
        '<i class="bi bi-gem text-muted" style="font-size: 1.2rem;"></i>';
    }
  });
}

function toggleInputs(gameInProgress) {
  startBtn.disabled = gameInProgress;
  if (gameInProgress) {
    startBtn.classList.add("opacity-50");
  } else {
    startBtn.classList.remove("opacity-50");
  }

  cashoutBtn.disabled = !gameInProgress || safeClicks === 0;
  minesSlider.disabled = gameInProgress;
  stakeInput.disabled = gameInProgress;

  const quickBtns = document.querySelectorAll(".bet-quick-btn");
  quickBtns.forEach((btn) => (btn.disabled = gameInProgress));
}

function showBanner(message, type) {
  statusText.textContent = message;

  gameStatusBanner.className = "status-banner mb-3 text-center";
  gameStatusBanner.classList.remove("opacity-0");

  if (type === "success") {
    gameStatusBanner.classList.add("success-mode");
  } else if (type === "danger") {
    gameStatusBanner.classList.add("danger-mode");
  }
}

function addHistoryEntry(multiplier, winnings, status) {
  const timestamp = new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const profit = status === "Win" ? winnings - stake : -stake;

  const entry = {
    time: timestamp,
    stake: stake,
    mines: numMines,
    multiplier: multiplier,
    status: status,
    profit: profit,
  };

  recentBets.unshift(entry);
  if (recentBets.length > 10) {
    recentBets.pop();
  }

  localStorage.setItem("mines_history", JSON.stringify(recentBets));
  renderHistory();
}

function renderHistory() {
  historyLogEl.innerHTML = "";

  if (recentBets.length === 0) {
    historyLogEl.innerHTML = `
      <tr class="empty-row">
        <td colspan="6" class="text-center text-muted py-3">No games played yet. Start bet to see logs.</td>
      </tr>
    `;
    return;
  }

  recentBets.forEach((bet) => {
    const row = document.createElement("tr");

    const profitText =
      (bet.profit >= 0 ? "+" : "") + "$" + bet.profit.toFixed(2);
    const profitClass =
      bet.profit >= 0
        ? "text-success font-monospace fw-bold"
        : "text-danger font-monospace fw-bold";
    const statusBadge =
      bet.status === "Win"
        ? '<span class="outcome-badge win">✓ Win</span>'
        : '<span class="outcome-badge loss">✕ Loss</span>';

    row.innerHTML = `
      <td class="text-muted font-monospace">${bet.time}</td>
      <td class="font-monospace">$${bet.stake.toFixed(2)}</td>
      <td><span class="badge bg-secondary-subtle text-light">${bet.mines} Mines</span></td>
      <td class="font-monospace">${bet.multiplier.toFixed(2)}x</td>
      <td>${statusBadge}</td>
      <td class="${profitClass}">${profitText}</td>
    `;

    historyLogEl.appendChild(row);
  });
}

if (window.PJShared && window.PJShared.SDK) {
  window.PJShared.SDK.notifyParentReady("pj-mines");
}
if (window.PJShared && window.PJShared.Core) {
  window.PJShared.Core.registerStopHandler(() => {
    if (
      SoundManager.ctx &&
      SoundManager.ctx.state === "running" &&
      SoundManager.ctx.suspend
    ) {
      SoundManager.ctx.suspend().catch(() => {});
    }
  });
}
