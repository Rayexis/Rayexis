const CONFETTI_COLORS = ["#fde047", "#fb7185", "#34d399", "#60a5fa", "#f97316"];

export class Effects {
  constructor() {
    this.particles = [];
    this.rings = [];
    this.fade = 0.55;
    this.fadeTarget = 0.55;
    this.shakeTime = 0;
    this.shakeDuration = 0;
    this.shakeStrength = 0;
  }

  reset() {
    this.particles = [];
    this.rings = [];
    this.shakeTime = 0;
    this.shakeDuration = 0;
    this.shakeStrength = 0;
    this.fade = this.fadeTarget;
  }

  setFadeTarget(alpha) {
    this.fadeTarget = alpha;
  }

  shake(strength, duration) {
    this.shakeStrength = Math.max(this.shakeStrength, strength);
    this.shakeDuration = duration;
    this.shakeTime = duration;
  }

  getShakeOffset() {
    if (this.shakeTime <= 0 || this.shakeDuration <= 0) return { x: 0, y: 0 };
    const t = this.shakeTime / this.shakeDuration;
    const magnitude = this.shakeStrength * t * t;
    return {
      x: (Math.random() - 0.5) * 2 * magnitude,
      y: (Math.random() - 0.5) * 2 * magnitude,
    };
  }

  spawnConfetti(x, y) {
    for (let i = 0; i < 14; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 90 + Math.random() * 120;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        size: 2 + Math.random() * 2,
        life: 0.8 + Math.random() * 0.6,
        age: 0,
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        gravity: 260,
      });
    }
  }

  spawnExplosion(x, y) {
    for (let i = 0; i < 26; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 140 + Math.random() * 220;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 3 + Math.random() * 2,
        life: 0.7 + Math.random() * 0.4,
        age: 0,
        color: i % 2 === 0 ? "#fbbf24" : "#fb7185",
        gravity: 220,
      });
    }
    this.rings.push({
      x,
      y,
      radius: 10,
      growth: 260,
      life: 0.35,
      age: 0,
    });
  }

  update(dt) {
    // Fade overlay transitions.
    this.fade += (this.fadeTarget - this.fade) * Math.min(1, dt * 4);

    // Screen shake decay.
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      if (this.shakeTime <= 0) {
        this.shakeStrength = 0;
      }
    }

    // Particles.
    this.particles = this.particles.filter((p) => {
      p.age += dt;
      if (p.age > p.life) return false;
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      return p.y < 1000;
    });

    // Expanding rings.
    this.rings = this.rings.filter((r) => {
      r.age += dt;
      r.radius += r.growth * dt;
      return r.age < r.life;
    });
  }

  draw(ctx) {
    this.particles.forEach((p) => {
      const t = 1 - p.age / p.life;
      ctx.fillStyle = this.applyAlpha(p.color, t);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    });

    this.rings.forEach((r) => {
      const t = 1 - r.age / r.life;
      ctx.strokeStyle = `rgba(255, 200, 90, ${t})`;
      ctx.lineWidth = 6 * t;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.stroke();
    });
  }

  applyAlpha(color, alpha) {
    if (color.startsWith("#")) {
      const r = parseInt(color.slice(1, 3), 16);
      const g = parseInt(color.slice(3, 5), 16);
      const b = parseInt(color.slice(5, 7), 16);
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
    return color;
  }

  getFadeAlpha() {
    return this.fade;
  }
}
