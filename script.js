const WIDTH = 900;
const HEIGHT = 520;
const GRAVITY = 920;
const MOVE_ACCEL = 1350;
const MOVE_FRICTION = 1100;
const MAX_SPEED_X = 235;
const JUMP_VELOCITY = -370;
const AIR_JUMP_VELOCITY = -330;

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

const isEntryMenuOpen = () => document.body.classList.contains("entry-menu-open");

function injectEntryMenuStyles() {
  if (document.getElementById("entryMenuStyles")) {
    return;
  }

  const style = document.createElement("style");
  style.id = "entryMenuStyles";
  style.textContent = `
    body.entry-menu-open {
      overflow: hidden;
    }

    .entry-shell {
      position: fixed;
      inset: 0;
      z-index: 120;
      display: grid;
      place-items: center;
      padding: 16px;
      padding-top: max(16px, env(safe-area-inset-top));
      padding-right: max(16px, env(safe-area-inset-right));
      padding-bottom: max(16px, env(safe-area-inset-bottom));
      padding-left: max(16px, env(safe-area-inset-left));
      background: rgba(2, 8, 23, 0.54);
      backdrop-filter: blur(16px);
      opacity: 1;
      visibility: visible;
      transition: opacity 220ms ease, visibility 220ms ease;
    }

    .entry-shell.is-hidden {
      opacity: 0;
      visibility: hidden;
      pointer-events: none;
    }

    .entry-shell::before,
    .entry-shell::after {
      content: "";
      position: absolute;
      width: clamp(180px, 28vw, 320px);
      aspect-ratio: 1;
      border-radius: 50%;
      filter: blur(10px);
      opacity: 0.22;
      animation: entryFloat 7s ease-in-out infinite;
    }

    .entry-shell::before {
      top: 8%;
      left: 6%;
      background: radial-gradient(circle, var(--accent, #22d3ee), transparent 62%);
    }

    .entry-shell::after {
      right: 8%;
      bottom: 6%;
      animation-delay: -3s;
      background: radial-gradient(circle, rgba(52, 211, 153, 0.9), transparent 62%);
    }

    .entry-panel {
      position: relative;
      width: min(540px, 100%);
      padding: clamp(20px, 4vw, 30px);
      border-radius: 30px;
      border: 1px solid rgba(255, 255, 255, 0.12);
      background: linear-gradient(180deg, rgba(10, 18, 33, 0.96), rgba(4, 10, 20, 0.96));
      box-shadow: 0 30px 80px rgba(2, 8, 23, 0.46);
      overflow: hidden;
      animation: entryRise 0.45s cubic-bezier(0.2, 0.8, 0.2, 1);
    }

    .entry-panel::before {
      content: "";
      position: absolute;
      inset: 0 0 auto 0;
      height: 120px;
      background: radial-gradient(circle at top, rgba(255, 255, 255, 0.12), transparent 70%);
      pointer-events: none;
    }

    .entry-screen {
      position: relative;
      z-index: 1;
      display: none;
      gap: 14px;
    }

    .entry-screen.is-active {
      display: grid;
      animation: entryCopy 0.24s ease;
    }

    .entry-kicker {
      margin: 0;
      font-size: 0.78rem;
      font-weight: 800;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: var(--accent, #22d3ee);
    }

    .entry-panel h2 {
      margin: 0;
      font-size: clamp(1.8rem, 4vw, 2.6rem);
      line-height: 1;
      color: var(--text, #f7fbff);
    }

    .entry-copy {
      margin: 0;
      color: var(--muted, #c6d8ea);
      font-weight: 700;
      line-height: 1.6;
    }

    .entry-guide {
      display: grid;
      gap: 10px;
      padding: 12px 14px;
      border-radius: 18px;
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.08);
    }

    .entry-guide p {
      margin: 0;
      color: var(--muted, #c6d8ea);
      font-weight: 600;
      line-height: 1.55;
    }

    .entry-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin-top: 8px;
    }

    .entry-actions button {
      flex: 1 1 180px;
    }

    .entry-secondary {
      background: transparent !important;
      color: var(--text, #f7fbff) !important;
      border: 1px solid rgba(255, 255, 255, 0.16);
      box-shadow: none !important;
    }

    @media (max-width: 480px) {
      .entry-panel {
        border-radius: 24px;
        padding: 18px;
      }

      .entry-actions button {
        flex-basis: 100%;
      }
    }

    @keyframes entryFloat {
      0%, 100% { transform: translateY(0px) scale(1); }
      50% { transform: translateY(-14px) scale(1.06); }
    }

    @keyframes entryRise {
      from { transform: translateY(24px) scale(0.98); opacity: 0; }
      to { transform: translateY(0) scale(1); opacity: 1; }
    }

    @keyframes entryCopy {
      from { transform: translateY(10px); opacity: 0; }
      to { transform: translateY(0); opacity: 1; }
    }
  `;
  document.head.append(style);
}

function createEntryMenu({ title, kicker, description, tutorial, onStart }) {
  injectEntryMenuStyles();

  const shell = document.createElement("section");
  shell.className = "entry-shell is-hidden";
  shell.hidden = true;
  shell.innerHTML = `
    <article class="entry-panel" aria-label="${title} start screen">
      <section class="entry-screen is-active" data-entry-screen="home">
        <p class="entry-kicker">${kicker}</p>
        <h2>${title}</h2>
        <p class="entry-copy">${description}</p>
        <div class="entry-actions">
          <button type="button" data-entry-start>Start New Game</button>
          <button type="button" class="entry-secondary" data-entry-tutorial>Tutorial / Help</button>
        </div>
      </section>
      <section class="entry-screen" data-entry-screen="tutorial" hidden>
        <p class="entry-kicker">Tutorial</p>
        <h2>How To Play</h2>
        <div class="entry-guide">${tutorial.map((item) => `<p>${item}</p>`).join("")}</div>
        <div class="entry-actions">
          <button type="button" class="entry-secondary" data-entry-back>Back</button>
          <button type="button" data-entry-start>Start Game</button>
        </div>
      </section>
    </article>
  `;
  document.body.append(shell);

  const screens = [...shell.querySelectorAll(".entry-screen")];

  const showScreen = (name) => {
    screens.forEach((screen) => {
      const active = screen.dataset.entryScreen === name;
      screen.hidden = !active;
      screen.classList.toggle("is-active", active);
    });
  };

  const close = () => {
    shell.classList.add("is-hidden");
    document.body.classList.remove("entry-menu-open");
    window.setTimeout(() => {
      shell.hidden = true;
    }, 220);
  };

  const open = (screen = "home") => {
    showScreen(screen);
    shell.hidden = false;
    document.body.classList.add("entry-menu-open");
    requestAnimationFrame(() => {
      shell.classList.remove("is-hidden");
    });
  };

  shell.querySelectorAll("[data-entry-start]").forEach((button) => {
    button.addEventListener("click", () => {
      onStart();
      close();
    });
  });
  shell.querySelector("[data-entry-tutorial]").addEventListener("click", () => {
    showScreen("tutorial");
  });
  shell.querySelector("[data-entry-back]").addEventListener("click", () => {
    showScreen("home");
  });

  open();
}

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
  { x: 450, y: 314, radius: 10, minY: 274, maxY: 338, speed: 98, direction: 1, axis: "y" },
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
    airJumps: 1,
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
  } else if (player.jumpBuffer > 0 && player.airJumps > 0) {
    player.velocityY = AIR_JUMP_VELOCITY;
    player.airJumps -= 1;
    player.jumpBuffer = 0;
    msgEl.textContent = "Air jump spent. Land cleanly to recharge it.";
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
    player.airJumps = 1;
  }
}

function updateHazards(dt) {
  for (const hazard of hazards) {
    if (hazard.axis === "y") {
      hazard.y += hazard.speed * hazard.direction * dt;
      if (hazard.y < hazard.minY) {
        hazard.y = hazard.minY;
        hazard.direction = 1;
      } else if (hazard.y > hazard.maxY) {
        hazard.y = hazard.maxY;
        hazard.direction = -1;
      }
    } else {
      hazard.x += hazard.speed * hazard.direction * dt;
      if (hazard.x < hazard.minX) {
        hazard.x = hazard.minX;
        hazard.direction = 1;
      } else if (hazard.x > hazard.maxX) {
        hazard.x = hazard.maxX;
        hazard.direction = -1;
      }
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
  if (isEntryMenuOpen() || phase !== "running") {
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
    const pulse = 1 + Math.sin(elapsed * 5 + coin.x) * 0.12;
    ctx.fillStyle = "#fbbf24";
    ctx.beginPath();
    ctx.arc(coin.x, coin.y, 9 * pulse, 0, Math.PI * 2);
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
  if (isEntryMenuOpen()) {
    return;
  }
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
  if (isEntryMenuOpen()) {
    return;
  }
  if (event.key === "ArrowLeft" || event.key === "a") {
    controls.left = false;
  } else if (event.key === "ArrowRight" || event.key === "d") {
    controls.right = false;
  }
});

jumpBtn.addEventListener("pointerdown", (event) => {
  if (isEntryMenuOpen()) {
    return;
  }
  event.preventDefault();
  queueJump();
});

bindHoldButton(leftBtn, "left");
bindHoldButton(rightBtn, "right");
restartBtn.addEventListener("click", resetLevel);

resetLevel();
draw();
createEntryMenu({
  title: "Platformer Single Screen",
  kicker: "Precision Platformer",
  description: "Open on a clean run, learn the route, and collect every coin before claiming the exit door.",
  tutorial: [
    "Move with Left and Right, then jump with Up, W, Space, or the Jump button.",
    "Collect all five coins first. The exit only counts once every coin is picked up.",
    "Pink patrol drones reset you to the start, and falling off the map does the same.",
    "Buffered jumps and short coyote time help on touch, but timing still matters on the top ledges.",
  ],
  onStart: () => {
    resetLevel();
    lastFrame = performance.now();
  },
});
requestAnimationFrame(frame);
