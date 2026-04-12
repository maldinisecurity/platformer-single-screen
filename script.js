const WIDTH = 900;
const HEIGHT = 520;
const GRAVITY = 920;
const MOVE_ACCEL = 1350;
const MOVE_FRICTION = 1100;
const MAX_SPEED_X = 235;
const JUMP_VELOCITY = -370;

const canvas = document.getElementById("g");
const ctx = canvas.getContext("2d");
const coinsValueEl = document.getElementById("coinsValue");
const deathsValueEl = document.getElementById("deathsValue");
const timeValueEl = document.getElementById("timeValue");
const statusValueEl = document.getElementById("statusValue");
const msgEl = document.getElementById("msg");
const restartBtn = document.getElementById("restartBtn");
const leftBtn = document.getElementById("leftBtn");
const rightBtn = document.getElementById("rightBtn");
const jumpBtn = document.getElementById("jumpBtn");

const spawnPoint = { x: 70, y: 420 };
const door = { x: 812, y: 170, width: 36, height: 52 };
const platforms = [
  { x: 0, y: 500, width: 900, height: 20 },
  { x: 140, y: 420, width: 170, height: 14 },
  { x: 360, y: 346, width: 170, height: 14 },
  { x: 582, y: 272, width: 160, height: 14 },
  { x: 760, y: 212, width: 120, height: 14 },
];

const coinSpawns = [
  { x: 206, y: 389 },
  { x: 431, y: 315 },
  { x: 652, y: 241 },
  { x: 816, y: 182 },
  { x: 74, y: 468 },
];

const hazardTemplates = [
  { x: 260, y: 404, radius: 12, minX: 168, maxX: 288, speed: 120, direction: 1 },
  { x: 652, y: 256, radius: 12, minX: 602, maxX: 720, speed: 138, direction: -1 },
];

let player;
let coins;
let hazards;
let controls;
let deaths;
let elapsed;
let phase;
let lastFrame = performance.now();

function resetPlayer() {
  player = {
    x: spawnPoint.x,
    y: spawnPoint.y,
    width: 28,
    height: 38,
    velocityX: 0,
    velocityY: 0,
    onGround: false,
    coyoteTimer: 0,
    jumpBuffer: 0,
    facing: 1,
  };
}

function resetLevel() {
  resetPlayer();
  coins = coinSpawns.map((coin) => ({ ...coin, collected: false }));
  hazards = hazardTemplates.map((hazard) => ({ ...hazard }));
  controls = { left: false, right: false };
  deaths = 0;
  elapsed = 0;
  phase = "running";
  msgEl.textContent = "Collect all five coins, then reach the glowing exit door on the final ledge.";
  syncHud();
}

function syncHud() {
  const collected = coins.filter((coin) => coin.collected).length;
  coinsValueEl.textContent = `${collected} / ${coins.length}`;
  deathsValueEl.textContent = String(deaths);
  timeValueEl.textContent = `${elapsed.toFixed(1)}s`;
  statusValueEl.textContent = phase === "won" ? "Won" : "Running";
  statusValueEl.dataset.state = phase;
}

function queueJump() {
  player.jumpBuffer = 0.12;
}

function respawn(message) {
  deaths += 1;
  resetPlayer();
  msgEl.textContent = message;
  syncHud();
}

function circleHitsPlayer(circle) {
  const nearestX = Math.max(player.x, Math.min(circle.x, player.x + player.width));
  const nearestY = Math.max(player.y, Math.min(circle.y, player.y + player.height));
  const dx = circle.x - nearestX;
  const dy = circle.y - nearestY;
  return dx * dx + dy * dy <= circle.radius * circle.radius;
}

function updatePlayer(dt) {
  const horizontalInput = (controls.right ? 1 : 0) - (controls.left ? 1 : 0);

  if (horizontalInput !== 0) {
    player.velocityX += horizontalInput * MOVE_ACCEL * dt;
    player.facing = horizontalInput;
  } else if (player.velocityX !== 0) {
    const drag = MOVE_FRICTION * dt * Math.sign(player.velocityX);
    if (Math.abs(drag) > Math.abs(player.velocityX)) {
      player.velocityX = 0;
    } else {
      player.velocityX -= drag;
    }
  }

  player.velocityX = Math.max(-MAX_SPEED_X, Math.min(MAX_SPEED_X, player.velocityX));
  player.jumpBuffer = Math.max(0, player.jumpBuffer - dt);
  player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);

  if (player.jumpBuffer > 0 && player.coyoteTimer > 0) {
    player.velocityY = JUMP_VELOCITY;
    player.onGround = false;
    player.jumpBuffer = 0;
    player.coyoteTimer = 0;
  }

  const previousY = player.y;
  player.x += player.velocityX * dt;
  player.x = Math.max(0, Math.min(WIDTH - player.width, player.x));

  player.velocityY += GRAVITY * dt;
  player.y += player.velocityY * dt;
  player.onGround = false;

  for (const platform of platforms) {
    const fallingThroughPlatform =
      player.x + player.width > platform.x &&
      player.x < platform.x + platform.width &&
      previousY + player.height <= platform.y &&
      player.y + player.height >= platform.y &&
      player.velocityY >= 0;
    if (fallingThroughPlatform) {
      player.y = platform.y - player.height;
      player.velocityY = 0;
      player.onGround = true;
      player.coyoteTimer = 0.12;
    }
  }

  if (!player.onGround && player.coyoteTimer <= 0) {
    player.coyoteTimer = 0;
  }

  if (player.onGround) {
    player.coyoteTimer = 0.12;
  }
}

function updateHazards(dt) {
  for (const hazard of hazards) {
    hazard.x += hazard.speed * hazard.direction * dt;
    if (hazard.x < hazard.minX) {
      hazard.x = hazard.minX;
      hazard.direction = 1;
    } else if (hazard.x > hazard.maxX) {
      hazard.x = hazard.maxX;
      hazard.direction = -1;
    }

    if (circleHitsPlayer(hazard)) {
      respawn("A patrol drone clipped you. Back to the start.");
      return true;
    }
  }
  return false;
}

function collectCoins() {
  for (const coin of coins) {
    if (coin.collected) {
      continue;
    }
    const dx = player.x + player.width / 2 - coin.x;
    const dy = player.y + player.height / 2 - coin.y;
    if (Math.hypot(dx, dy) <= 22) {
      coin.collected = true;
      const remaining = coins.filter((entry) => !entry.collected).length;
      msgEl.textContent = remaining
        ? `${remaining} coin${remaining === 1 ? "" : "s"} left.`
        : "All coins collected. Reach the exit.";
      syncHud();
    }
  }
}

function playerAtExit() {
  const allCoinsCollected = coins.every((coin) => coin.collected);
  if (!allCoinsCollected) {
    return false;
  }
  return (
    player.x + player.width > door.x &&
    player.x < door.x + door.width &&
    player.y + player.height > door.y &&
    player.y < door.y + door.height
  );
}

function update(dt) {
  if (phase !== "running") {
    return;
  }

  elapsed += dt;
  updatePlayer(dt);

  if (player.y > HEIGHT + 50) {
    respawn("You fell off the course. Try the route again.");
    return;
  }

  if (updateHazards(dt)) {
    return;
  }

  collectCoins();
  if (playerAtExit()) {
    phase = "won";
    msgEl.textContent = `Run complete in ${elapsed.toFixed(1)} seconds with ${deaths} deaths.`;
    syncHud();
  } else {
    syncHud();
  }
}

function drawBackground() {
  const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  gradient.addColorStop(0, "#16395d");
  gradient.addColorStop(0.7, "#0a1727");
  gradient.addColorStop(1, "#050912");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.fillStyle = "rgba(255,255,255,0.05)";
  ctx.fillRect(0, 98, WIDTH, 18);
}

function drawPlatforms() {
  ctx.fillStyle = "#475569";
  for (const platform of platforms) {
    ctx.fillRect(platform.x, platform.y, platform.width, platform.height);
  }
}

function drawCoins() {
  for (const coin of coins) {
    if (coin.collected) {
      continue;
    }
    ctx.fillStyle = "#fbbf24";
    ctx.beginPath();
    ctx.arc(coin.x, coin.y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#fef3c7";
    ctx.stroke();
  }
}

function drawHazards() {
  for (const hazard of hazards) {
    ctx.fillStyle = "#fb7185";
    ctx.beginPath();
    ctx.arc(hazard.x, hazard.y, hazard.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#fecdd3";
    ctx.stroke();
  }
}

function drawDoor() {
  const open = coins.every((coin) => coin.collected);
  const doorGradient = ctx.createLinearGradient(door.x, door.y, door.x, door.y + door.height);
  doorGradient.addColorStop(0, open ? "#34d399" : "#64748b");
  doorGradient.addColorStop(1, open ? "#059669" : "#334155");
  ctx.fillStyle = doorGradient;
  ctx.fillRect(door.x, door.y, door.width, door.height);
  ctx.strokeStyle = open ? "#a7f3d0" : "#cbd5e1";
  ctx.strokeRect(door.x, door.y, door.width, door.height);
}

function drawPlayer() {
  ctx.fillStyle = "#22d3ee";
  ctx.fillRect(player.x, player.y, player.width, player.height);
  ctx.fillStyle = "#0f172a";
  const eyeX = player.facing >= 0 ? player.x + player.width - 8 : player.x + 8;
  ctx.fillRect(eyeX, player.y + 10, 4, 4);
}

function drawOverlay() {
  if (phase !== "won") {
    return;
  }
  ctx.fillStyle = "rgba(2, 8, 23, 0.38)";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.textAlign = "center";
  ctx.fillStyle = "#f8fafc";
  ctx.font = "700 34px Trebuchet MS";
  ctx.fillText("Course Clear", WIDTH / 2, HEIGHT / 2 - 12);
  ctx.font = "600 18px Trebuchet MS";
  ctx.fillStyle = "#d1fae5";
  ctx.fillText("Restart the run for another attempt.", WIDTH / 2, HEIGHT / 2 + 18);
}

function draw() {
  drawBackground();
  drawPlatforms();
  drawDoor();
  drawCoins();
  drawHazards();
  drawPlayer();
  drawOverlay();
}

function frame(now) {
  const dt = Math.min((now - lastFrame) / 1000, 0.03);
  lastFrame = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}

function bindHoldButton(button, key) {
  const start = (event) => {
    event.preventDefault();
    controls[key] = true;
  };
  const stop = () => {
    controls[key] = false;
  };
  button.addEventListener("pointerdown", start);
  button.addEventListener("pointerup", stop);
  button.addEventListener("pointerleave", stop);
  button.addEventListener("pointercancel", stop);
}

addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft" || event.key === "a") {
    controls.left = true;
  } else if (event.key === "ArrowRight" || event.key === "d") {
    controls.right = true;
  } else if (event.key === "ArrowUp" || event.key === "w" || event.key === " ") {
    event.preventDefault();
    queueJump();
  }
});

addEventListener("keyup", (event) => {
  if (event.key === "ArrowLeft" || event.key === "a") {
    controls.left = false;
  } else if (event.key === "ArrowRight" || event.key === "d") {
    controls.right = false;
  }
});

jumpBtn.addEventListener("pointerdown", (event) => {
  event.preventDefault();
  queueJump();
});

bindHoldButton(leftBtn, "left");
bindHoldButton(rightBtn, "right");
restartBtn.addEventListener("click", resetLevel);

resetLevel();
draw();
requestAnimationFrame(frame);
