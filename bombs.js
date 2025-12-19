const BOMB_RADIUS = 14;
const EXPLOSION_DURATION = 0.45;

export class BombManager {
  constructor(width, height, groundHeight) {
    this.w = width;
    this.h = height;
    this.ground = groundHeight;
    this.bombs = [];
  }

  reset() {
    this.bombs = [];
  }

  maybeSpawn(pipeX, gapTop, gapHeight, chance) {
    if (Math.random() > chance) return;
    const padding = 16;
    const minY = gapTop + padding;
    const maxY = gapTop + gapHeight - padding;
    const y = Math.max(minY, Math.min(maxY, gapTop + Math.random() * gapHeight));
    const x = pipeX + 40 + Math.random() * 80;
    this.bombs.push({
      x,
      y,
      radius: BOMB_RADIUS,
      pulse: Math.random() * Math.PI * 2,
      state: "alive",
      timer: 0,
    });
  }

  update(bird, dt, scrollSpeed, onExplode) {
    let exploded = false;
    this.bombs = this.bombs.filter((bomb) => {
      bomb.pulse += dt * 5;

      if (bomb.state === "alive") {
        bomb.x -= scrollSpeed * dt;
        const dx = bird.x - bomb.x;
        const dy = bird.y - bomb.y;
        const distSq = dx * dx + dy * dy;
        const hitRadius = (bomb.radius + bird.radius) ** 2;
        if (distSq < hitRadius) {
          bomb.state = "exploding";
          bomb.timer = 0;
          exploded = true;
          if (onExplode) onExplode(bomb);
        }
      } else if (bomb.state === "exploding") {
        bomb.timer += dt;
        if (bomb.timer >= EXPLOSION_DURATION) {
          return false;
        }
      }

      return bomb.x > -80;
    });
    return exploded;
  }

  draw(ctx) {
    this.bombs.forEach((bomb) => {
      if (bomb.state === "alive") {
        const pulseScale = 1 + Math.sin(bomb.pulse) * 0.08;
        const r = bomb.radius * pulseScale;
        const gradient = ctx.createRadialGradient(bomb.x - 4, bomb.y - 4, 4, bomb.x, bomb.y, r + 12);
        gradient.addColorStop(0, "#ffe08a");
        gradient.addColorStop(0.5, "#f97316");
        gradient.addColorStop(1, "#c2410c");
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(bomb.x, bomb.y, r, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = "rgba(0, 0, 0, 0.4)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(bomb.x, bomb.y, r + 1, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
        ctx.beginPath();
        ctx.arc(bomb.x + r * 0.25, bomb.y - r * 0.35, r * 0.3, 0, Math.PI * 2);
        ctx.fill();
      } else if (bomb.state === "exploding") {
        const t = Math.min(1, bomb.timer / EXPLOSION_DURATION);
        const radius = bomb.radius + 90 * t;
        ctx.strokeStyle = `rgba(255, 120, 60, ${1 - t})`;
        ctx.lineWidth = 8 * (1 - t);
        ctx.beginPath();
        ctx.arc(bomb.x, bomb.y, radius, 0, Math.PI * 2);
        ctx.stroke();
      }
    });
  }
}
