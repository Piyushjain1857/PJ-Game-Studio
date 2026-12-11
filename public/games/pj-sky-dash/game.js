// PJ Sky Dash (Draft Compatibility Build)
// Based on MIT-licensed Flappy Bird (HTML5 + JS) by Samuel Custodio.
// Third-party Flappy Bird sprites and audio omitted; temporary vector shapes
// and procedural tones are used strictly for internal Phase 1.5 Dev Preview.

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const WIDTH = 288;
const HEIGHT = 512;
const GROUND_HEIGHT = 112;
const GRAVITY = 0.25;
const JUMP = -4.5;
const PIPE_GAP = 108;
const PIPE_DISTANCE = 140;
const PIPE_WIDTH = 52;
const BIRD_RADIUS = 12;
const BASE_Y = HEIGHT - GROUND_HEIGHT;

const STATE = { Splash: 0, Game: 1, Over: 2 };
let gameState = STATE.Splash;
let paused = false;
let score = 0;
let pipes = [];
let bird;
let baseX = 0;
let frame = 0;
let pipeSpawnTimer = 0;
let rafId = 0;

function resetGame() {
  score = 0;
  pipes = [];
  bird = {
    x: 64,
    y: HEIGHT / 2,
    vy: 0,
    frame: 0,
    rot: 0,
    radius: BIRD_RADIUS,
  };
  baseX = 0;
  frame = 0;
  pipeSpawnTimer = 0;
}

function spawnPipe() {
  const topY =
    Math.floor(Math.random() * (HEIGHT - GROUND_HEIGHT - PIPE_GAP - 80)) + 40;
  pipes.push({
    x: WIDTH,
    top: topY,
    bottom: topY + PIPE_GAP,
    passed: false,
  });
}

function playTone(kind) {
  if (!window.PJShared || !window.PJShared.Audio) return;
  window.PJShared.Audio.init();
  if (kind === "wing")
    window.PJShared.Audio.playTone(480, 0.08, "triangle", 0.06);
  else if (kind === "point")
    window.PJShared.Audio.playTone(760, 0.12, "sine", 0.08);
  else if (kind === "hit")
    window.PJShared.Audio.playTone(160, 0.2, "sawtooth", 0.1);
  else window.PJShared.Audio.playTone(360, 0.08, "sine", 0.05);
}

function drawBackground() {
  const grad = ctx.createLinearGradient(0, 0, 0, BASE_Y);
  grad.addColorStop(0, "#0f172a");
  grad.addColorStop(1, "#1e3a5f");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, WIDTH, BASE_Y);
}

function drawBase() {
  ctx.fillStyle = "#334155";
  ctx.fillRect(0, BASE_Y, WIDTH, GROUND_HEIGHT);
  ctx.fillStyle = "#22c55e";
  for (let x = baseX; x < WIDTH + 24; x += 24) {
    ctx.fillRect(x, BASE_Y, 14, 10);
  }
}

function drawBird() {
  ctx.save();
  ctx.translate(bird.x, bird.y);
  ctx.rotate(bird.rot);
  ctx.fillStyle = "#38bdf8";
  ctx.beginPath();
  ctx.arc(0, 0, BIRD_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#facc15";
  ctx.beginPath();
  ctx.moveTo(8, -3);
  ctx.lineTo(18, 1);
  ctx.lineTo(8, 5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(4, -4, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPipes() {
  pipes.forEach((pipe) => {
    ctx.fillStyle = "#10b981";
    ctx.fillRect(pipe.x, 0, PIPE_WIDTH, pipe.top);
    ctx.fillRect(pipe.x, pipe.bottom, PIPE_WIDTH, BASE_Y - pipe.bottom);
    ctx.strokeStyle = "#6ee7b7";
    ctx.lineWidth = 2;
    ctx.strokeRect(pipe.x + 1, 0, PIPE_WIDTH - 2, pipe.top);
    ctx.strokeRect(
      pipe.x + 1,
      pipe.bottom,
      PIPE_WIDTH - 2,
      BASE_Y - pipe.bottom,
    );
  });
}

function drawOverlayText() {
  ctx.textAlign = "center";
  ctx.fillStyle = "#f8fafc";
  if (gameState === STATE.Splash) {
    ctx.font = "bold 24px system-ui, sans-serif";
    ctx.fillText("PJ SKY DASH", WIDTH / 2, 130);
    ctx.font = "14px system-ui, sans-serif";
    ctx.fillStyle = "#cbd5e1";
    ctx.fillText("Tap or press Space to fly", WIDTH / 2, 162);
  } else {
    ctx.font = "bold 34px system-ui, sans-serif";
    ctx.fillText(String(score), WIDTH / 2, 58);
    if (gameState === STATE.Over) {
      ctx.fillStyle = "rgba(15, 23, 42, 0.8)";
      ctx.fillRect(34, 170, WIDTH - 68, 96);
      ctx.fillStyle = "#f87171";
      ctx.font = "bold 22px system-ui, sans-serif";
      ctx.fillText("CRASHED", WIDTH / 2, 206);
      ctx.fillStyle = "#e2e8f0";
      ctx.font = "14px system-ui, sans-serif";
      ctx.fillText("Tap or Space to Retry", WIDTH / 2, 238);
    }
  }
}

function update() {
  if (paused) return;
  frame++;
  if (gameState === STATE.Game) {
    bird.vy += GRAVITY;
    bird.y += bird.vy;
    bird.rot = Math.min(Math.PI / 4, Math.max(-0.35, bird.vy / 10));

    pipeSpawnTimer++;
    if (pipeSpawnTimer > PIPE_DISTANCE) {
      spawnPipe();
      pipeSpawnTimer = 0;
    }

    pipes.forEach((pipe) => {
      pipe.x -= 2;
      if (
        bird.x + bird.radius > pipe.x &&
        bird.x - bird.radius < pipe.x + PIPE_WIDTH
      ) {
        if (
          bird.y - bird.radius < pipe.top ||
          bird.y + bird.radius > pipe.bottom
        ) {
          gameState = STATE.Over;
          playTone("hit");
        }
      }
      if (!pipe.passed && bird.x > pipe.x + PIPE_WIDTH) {
        score++;
        pipe.passed = true;
        playTone("point");
      }
    });

    if (pipes.length && pipes[0].x < -PIPE_WIDTH) pipes.shift();
    if (bird.y + bird.radius > BASE_Y) {
      bird.y = BASE_Y - bird.radius;
      gameState = STATE.Over;
      playTone("hit");
    }
    if (bird.y - bird.radius < 0) {
      bird.y = bird.radius;
      bird.vy = 0;
    }
  }
  baseX = (baseX - 2) % 24;
}

function render() {
  drawBackground();
  drawPipes();
  drawBase();
  drawBird();
  drawOverlayText();
}

function loop() {
  update();
  render();
  rafId = requestAnimationFrame(loop);
}

function flap() {
  paused = false;
  if (gameState === STATE.Splash) {
    resetGame();
    gameState = STATE.Game;
    bird.vy = JUMP;
    playTone("wing");
  } else if (gameState === STATE.Game) {
    bird.vy = JUMP;
    playTone("wing");
  } else if (gameState === STATE.Over) {
    resetGame();
    gameState = STATE.Splash;
    playTone("swoosh");
  }
}

document.addEventListener("keydown", (e) => {
  if (e.code === "Space" || e.key === " " || e.code === "ArrowUp") {
    e.preventDefault();
    flap();
  }
});
canvas.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  flap();
});

resetGame();
loop();

if (window.PJShared && window.PJShared.SDK) {
  window.PJShared.SDK.notifyParentReady("pj-sky-dash");
}
if (window.PJShared && window.PJShared.Core) {
  window.PJShared.Core.registerStopHandler(() => {
    paused = true;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  });
}
