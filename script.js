import { Background } from "./background.js";
import { BombManager } from "./bombs.js";
import { Effects } from "./effects.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const WIDTH = canvas.width;
const HEIGHT = canvas.height;
const GROUND_HEIGHT = 90;

const GRAVITY = 1900;
const FLAP_VELOCITY = -540;
const PIPE_WIDTH = 78;
const BASE_GAP = 180;
const MIN_GAP = 125;
const BASE_SPEED = 200;
const BASE_SPAWN = 1.25;

const STATE = {
  MENU: "menu",
  PLAYING: "playing",
  DEAD: "dead",
};

const game = {
  state: STATE.MENU,
  pipes: [],
  score: 0,
  best: 0,
  spawnTimer: 0,
  lastTime: performance.now(),
  elapsed: 0,
  bird: createBird(),
};

const background = new Background(WIDTH, HEIGHT);
const effects = new Effects();
const bombs = new BombManager(WIDTH, HEIGHT, GROUND_HEIGHT);

function createBird() {
  return {
    x: WIDTH * 0.28,
    y: HEIGHT * 0.48,
    radius: 16,
    velocity: 0,
    wingTime: 0,
    idleTime: 0,
  };
}

function resetRound() {
  game.pipes = [];
  game.score = 0;
  game.spawnTimer = 0;
  game.elapsed = 0;
  game.bird = createBird();
  game.state = STATE.MENU;
  background.reset();
  bombs.reset();
  effects.reset();
  effects.setFadeTarget(0.55);
}

function startGame() {
  if (game.state === STATE.PLAYING) return;
  game.state = STATE.PLAYING;
  game.pipes = [];
  bombs.reset();
  game.spawnTimer = 0;
  game.elapsed = 0;
  game.bird.velocity = -280;
  effects.setFadeTarget(0);
}

function gameOver() {
  if (game.state === STATE.DEAD) return;
  game.state = STATE.DEAD;
  game.best = Math.max(game.best, game.score);
  effects.shake(10, 0.5);
  effects.setFadeTarget(0.65);
}

function difficultyFactor() {
  const scoreFactor = 1 + game.score * 0.08;
  const timeFactor = 1 + game.elapsed * 0.03;
  return Math.min(scoreFactor * timeFactor, 3.4);
}

function currentGap() {
  const diff = difficultyFactor();
  return Math.max(MIN_GAP, BASE_GAP - (diff - 1) * 20);
}

function currentSpeed() {
  const diff = difficultyFactor();
  return BASE_SPEED + (diff - 1) * 85;
}

function currentSpawnInterval() {
  const diff = difficultyFactor();
  return Math.max(0.68, BASE_SPAWN - (diff - 1) * 0.16);
}

function spawnPipe() {
  const gap = currentGap();
  const playableHeight = HEIGHT - GROUND_HEIGHT;
  const minTop = 50;
  const maxTop = playableHeight - gap - 70;
  const topHeight = minTop + Math.random() * (maxTop - minTop);

  game.pipes.push({
    x: WIDTH + PIPE_WIDTH,
    topHeight,
    gap,
    passed: false,
  });

  const bombChance = Math.min(0.12 + difficultyFactor() * 0.07, 0.48);
  bombs.maybeSpawn(WIDTH + PIPE_WIDTH, topHeight, gap, bombChance);
}

function updateBird(dt) {
  const bird = game.bird;
  bird.wingTime += dt * 12;

  if (game.state === STATE.MENU) {
    bird.idleTime += dt;
    bird.y = HEIGHT * 0.46 + Math.sin(bird.idleTime * 2) * 6;
    bird.velocity = 0;
    return;
  }

  if (game.state !== STATE.PLAYING) return;

  bird.velocity += GRAVITY * dt;
  bird.y += bird.velocity * dt;
}

function updatePipes(dt, speed) {
  if (game.state !== STATE.PLAYING) return;
  game.spawnTimer += dt;
  if (game.spawnTimer >= currentSpawnInterval()) {
    spawnPipe();
    game.spawnTimer = 0;
  }

  const playableHeight = HEIGHT - GROUND_HEIGHT;
  game.pipes = game.pipes.filter((pipe) => pipe.x + PIPE_WIDTH > -40);
  game.pipes.forEach((pipe) => {
    pipe.x -= speed * dt;
    if (!pipe.passed && pipe.x + PIPE_WIDTH < game.bird.x - game.bird.radius) {
      pipe.passed = true;
      game.score += 1;
      effects.spawnConfetti(game.bird.x + 12, game.bird.y);
    }

    const hitTop = circleRectCollision(
      game.bird.x,
      game.bird.y,
      game.bird.radius,
      pipe.x,
      0,
      PIPE_WIDTH,
      pipe.topHeight
    );
    const hitBottom = circleRectCollision(
      game.bird.x,
      game.bird.y,
      game.bird.radius,
      pipe.x,
      playableHeight - (playableHeight - pipe.topHeight - pipe.gap),
      PIPE_WIDTH,
      playableHeight - pipe.topHeight - pipe.gap
    );
    if (hitTop || hitBottom) {
      effects.shake(7, 0.4);
      gameOver();
    }
  });
}

function updateBombs(dt, speed) {
  const shouldMove = game.state === STATE.PLAYING;
  const scrollerSpeed = shouldMove ? speed : speed * 0.15;
  const exploded = bombs.update(game.bird, dt, scrollerSpeed, (bomb) => {
    effects.spawnExplosion(bomb.x, bomb.y);
  });
  if (exploded) {
    gameOver();
  }
}

function circleRectCollision(px, py, radius, rx, ry, rw, rh) {
  const closestX = Math.max(rx, Math.min(px, rx + rw));
  const closestY = Math.max(ry, Math.min(py, ry + rh));
  const dx = px - closestX;
  const dy = py - closestY;
  return dx * dx + dy * dy < radius * radius;
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function update(dt) {
  const speed = currentSpeed();
  background.update(dt, difficultyFactor());
  effects.update(dt);

  if (game.state === STATE.PLAYING) {
    game.elapsed += dt;
  }

  updateBird(dt);
  updatePipes(dt, speed);
  updateBombs(dt, speed);

  const ceilingHit = game.bird.y - game.bird.radius <= 0;
  const floorHit = game.bird.y + game.bird.radius >= HEIGHT - GROUND_HEIGHT;
  if (game.state === STATE.PLAYING && (ceilingHit || floorHit)) {
    effects.shake(7, 0.35);
    gameOver();
  }
}

function drawGround() {
  const y = HEIGHT - GROUND_HEIGHT;
  ctx.fillStyle = "#e8d9b5";
  ctx.fillRect(0, y, WIDTH, GROUND_HEIGHT);
  ctx.fillStyle = "#d2c299";
  ctx.fillRect(0, y, WIDTH, 14);

  // Rolling stripes for subtle motion.
  ctx.strokeStyle = "rgba(0, 0, 0, 0.08)";
  ctx.lineWidth = 6;
  const stripeOffset = (Date.now() * 0.04) % 80;
  for (let i = -80; i < WIDTH + 80; i += 40) {
    ctx.beginPath();
    ctx.moveTo(i + stripeOffset, y + 20);
    ctx.lineTo(i + stripeOffset + 20, y + 38);
    ctx.stroke();
  }
}

function drawPipes() {
  game.pipes.forEach((pipe) => {
    const playableHeight = HEIGHT - GROUND_HEIGHT;
    const bottomHeight = playableHeight - pipe.topHeight - pipe.gap;
    const gradient = ctx.createLinearGradient(pipe.x, 0, pipe.x + PIPE_WIDTH, 0);
    gradient.addColorStop(0, "#6fd28f");
    gradient.addColorStop(0.5, "#4ca96c");
    gradient.addColorStop(1, "#3d8f59");
    ctx.fillStyle = gradient;
    ctx.strokeStyle = "rgba(0, 0, 0, 0.25)";
    ctx.lineWidth = 3;

    // Top pipe.
    ctx.beginPath();
    ctx.rect(pipe.x, 0, PIPE_WIDTH, pipe.topHeight);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#8ee3aa";
    ctx.fillRect(pipe.x - 5, pipe.topHeight - 24, PIPE_WIDTH + 10, 24);

    // Bottom pipe.
    const bottomY = playableHeight - bottomHeight;
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.rect(pipe.x, bottomY, PIPE_WIDTH, bottomHeight);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#8ee3aa";
    ctx.fillRect(pipe.x - 5, bottomY, PIPE_WIDTH + 10, 24);

    // Edge shine.
    ctx.fillStyle = "rgba(255, 255, 255, 0.25)";
    ctx.fillRect(pipe.x + 6, 6, 6, pipe.topHeight - 12);
    ctx.fillRect(pipe.x + 6, bottomY + 6, 6, bottomHeight - 12);
  });
}

function drawBird() {
  const bird = game.bird;
  const angle = clamp(bird.velocity / 900, -0.5, 0.65);
  const wingAngle = Math.sin(bird.wingTime) * 0.3;

  ctx.save();
  ctx.translate(bird.x, bird.y);
  ctx.rotate(angle);

  // Body.
  const bodyGradient = ctx.createLinearGradient(-bird.radius, 0, bird.radius, 0);
  bodyGradient.addColorStop(0, "#ffd166");
  bodyGradient.addColorStop(1, "#ffb347");
  ctx.fillStyle = bodyGradient;
  ctx.beginPath();
  ctx.ellipse(0, 0, bird.radius + 3, bird.radius, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wing.
  ctx.save();
  ctx.rotate(wingAngle - 0.6);
  ctx.fillStyle = "#fcbf49";
  ctx.beginPath();
  ctx.ellipse(-4, 6, bird.radius * 0.7, bird.radius * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Beak.
  ctx.fillStyle = "#ef476f";
  ctx.beginPath();
  ctx.moveTo(bird.radius + 4, -2);
  ctx.lineTo(bird.radius + 14, 2);
  ctx.lineTo(bird.radius + 4, 8);
  ctx.closePath();
  ctx.fill();

  // Eye.
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(bird.radius * 0.3, -bird.radius * 0.35, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#1f2937";
  ctx.beginPath();
  ctx.arc(bird.radius * 0.36, -bird.radius * 0.35, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawScore() {
  ctx.textAlign = "center";
  ctx.font = "bold 46px 'Segoe UI'";
  ctx.lineWidth = 6;
  ctx.strokeStyle = "rgba(0, 0, 0, 0.35)";
  ctx.strokeText(game.score.toString(), WIDTH / 2, 74);
  ctx.fillStyle = "#fff";
  ctx.fillText(game.score.toString(), WIDTH / 2, 74);
}

function drawMenu() {
  ctx.save();
  ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
  ctx.textAlign = "center";
  const t = Date.now() * 0.0015;
  const bob = Math.sin(t * 2) * 6;

  ctx.font = "bold 42px 'Segoe UI'";
  ctx.fillText("Sky Sprint", WIDTH / 2, HEIGHT * 0.34 + bob);
  ctx.font = "20px 'Segoe UI'";
  ctx.fillText("Dodge pipes and bombs", WIDTH / 2, HEIGHT * 0.36 + bob + 26);

  const pulse = 0.55 + Math.sin(t * 3) * 0.2;
  ctx.fillStyle = `rgba(255, 255, 255, ${pulse})`;
  ctx.fillRect(WIDTH / 2 - 110, HEIGHT * 0.6 - 28, 220, 56);
  ctx.fillStyle = "#0f172a";
  ctx.font = "18px 'Segoe UI'";
  ctx.fillText("Click or Space to Start", WIDTH / 2, HEIGHT * 0.6 + 6);
  ctx.restore();
}

function drawGameOver() {
  ctx.save();
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
  ctx.font = "bold 34px 'Segoe UI'";
  ctx.fillText("Game Over", WIDTH / 2, HEIGHT * 0.42);
  ctx.font = "20px 'Segoe UI'";
  ctx.fillText(`Score: ${game.score}   Best: ${game.best}`, WIDTH / 2, HEIGHT * 0.48);

  const pulse = 0.6 + Math.sin(Date.now() * 0.006) * 0.2;
  ctx.fillStyle = `rgba(255, 255, 255, ${pulse})`;
  ctx.fillRect(WIDTH / 2 - 90, HEIGHT * 0.56 - 24, 180, 48);
  ctx.fillStyle = "#0f172a";
  ctx.font = "18px 'Segoe UI'";
  ctx.fillText("Restart (Space/Click)", WIDTH / 2, HEIGHT * 0.56 + 4);
  ctx.restore();
}

function drawOverlay() {
  const alpha = clamp(effects.getFadeAlpha(), 0, 0.8);
  if (alpha <= 0.01) return;
  ctx.fillStyle = `rgba(10, 18, 38, ${alpha})`;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
}

function draw() {
  const shake = effects.getShakeOffset();
  ctx.save();
  ctx.translate(shake.x, shake.y);

  background.draw(ctx, game.pipes.length ? game.pipes[0].x : 0);
  drawPipes();
  bombs.draw(ctx);
  drawGround();
  drawBird();
  effects.draw(ctx);
  ctx.restore();

  if (game.state === STATE.PLAYING) {
    drawScore();
  }

  drawOverlay();

  if (game.state === STATE.MENU) {
    drawMenu();
  } else if (game.state === STATE.DEAD) {
    drawGameOver();
  }
}

function loop(timestamp) {
  const dt = clamp((timestamp - game.lastTime) / 1000, 0, 0.04);
  game.lastTime = timestamp;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

function flap() {
  if (game.state === STATE.MENU) {
    startGame();
  } else if (game.state === STATE.DEAD) {
    resetRound();
    startGame();
  } else if (game.state === STATE.PLAYING) {
    game.bird.velocity = FLAP_VELOCITY;
    game.bird.wingTime = 0;
  }
}

// Input handlers.
window.addEventListener("keydown", (event) => {
  if (event.code === "Space") {
    event.preventDefault();
    flap();
  }
});
canvas.addEventListener("mousedown", flap);
canvas.addEventListener("touchstart", (e) => {
  e.preventDefault();
  flap();
});

resetRound();
requestAnimationFrame(loop);
