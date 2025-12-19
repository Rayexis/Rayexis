const CLOUD_COLORS = ["#ffffff", "#eef6ff", "#dfefff"];
const MOUNTAIN_FAR = "#c2d8f2";
const MOUNTAIN_NEAR = "#9bb8dd";
const HILL_FORE = "#7fa6ce";

export class Background {
  constructor(width, height) {
    this.w = width;
    this.h = height;
    this.clouds = this.createClouds();
    this.time = 0;
  }

  createClouds() {
    const clouds = [];
    for (let i = 0; i < 8; i += 1) {
      clouds.push({
        x: Math.random() * this.w,
        y: Math.random() * this.h * 0.5 + 20,
        scale: 0.7 + Math.random() * 0.9,
        speed: 12 + Math.random() * 22,
        color: CLOUD_COLORS[Math.floor(Math.random() * CLOUD_COLORS.length)],
      });
    }
    return clouds;
  }

  reset() {
    this.clouds = this.createClouds();
    this.time = 0;
  }

  update(dt, speedFactor) {
    this.time += dt;
    this.clouds.forEach((cloud) => {
      cloud.x -= cloud.speed * dt * (0.4 + speedFactor * 0.1);
      if (cloud.x < -120) {
        cloud.x = this.w + Math.random() * 140;
        cloud.y = Math.random() * this.h * 0.5 + 20;
        cloud.scale = 0.7 + Math.random() * 0.9;
      }
    });
  }

  drawSky(ctx) {
    const gradient = ctx.createLinearGradient(0, 0, 0, this.h);
    gradient.addColorStop(0, "#9fceff");
    gradient.addColorStop(1, "#e3f2ff");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, this.w, this.h);

    ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
    ctx.beginPath();
    ctx.arc(this.w * 0.86, this.h * 0.18, 40, 0, Math.PI * 2);
    ctx.fill();
  }

  drawMountains(ctx) {
    ctx.fillStyle = MOUNTAIN_FAR;
    ctx.beginPath();
    ctx.moveTo(-40, this.h * 0.6);
    ctx.lineTo(this.w * 0.2, this.h * 0.32);
    ctx.lineTo(this.w * 0.48, this.h * 0.62);
    ctx.lineTo(this.w * 0.7, this.h * 0.28);
    ctx.lineTo(this.w * 1.05, this.h * 0.58);
    ctx.lineTo(this.w + 40, this.h);
    ctx.lineTo(-40, this.h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = MOUNTAIN_NEAR;
    ctx.beginPath();
    ctx.moveTo(-60, this.h * 0.68);
    ctx.lineTo(this.w * 0.18, this.h * 0.38);
    ctx.lineTo(this.w * 0.45, this.h * 0.68);
    ctx.lineTo(this.w * 0.62, this.h * 0.42);
    ctx.lineTo(this.w * 0.9, this.h * 0.7);
    ctx.lineTo(this.w + 60, this.h);
    ctx.lineTo(-60, this.h);
    ctx.closePath();
    ctx.fill();
  }

  drawHills(ctx, offset) {
    ctx.fillStyle = HILL_FORE;
    ctx.beginPath();
    ctx.moveTo(-200 + offset * 0.4, this.h * 0.82);
    ctx.quadraticCurveTo(this.w * 0.1 + offset * 0.4, this.h * 0.75, this.w * 0.25 + offset * 0.4, this.h * 0.85);
    ctx.quadraticCurveTo(this.w * 0.45 + offset * 0.4, this.h * 0.78, this.w * 0.65 + offset * 0.4, this.h * 0.9);
    ctx.quadraticCurveTo(this.w * 0.82 + offset * 0.4, this.h * 0.83, this.w * 1.1 + offset * 0.4, this.h);
    ctx.lineTo(this.w + 20, this.h);
    ctx.lineTo(-200, this.h);
    ctx.closePath();
    ctx.fill();
  }

  drawClouds(ctx) {
    this.clouds.forEach((cloud) => {
      ctx.fillStyle = cloud.color;
      const w = 70 * cloud.scale;
      const h = 35 * cloud.scale;
      const jitter = Math.sin(this.time * 2 + cloud.x * 0.01) * 4;
      ctx.beginPath();
      ctx.ellipse(cloud.x, cloud.y + jitter, w, h, 0, 0, Math.PI * 2);
      ctx.ellipse(cloud.x + w * 0.5, cloud.y + jitter - 6, w * 0.8, h * 0.8, 0, 0, Math.PI * 2);
      ctx.ellipse(cloud.x - w * 0.4, cloud.y + jitter - 4, w * 0.7, h * 0.8, 0, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  draw(ctx, scrollOffset) {
    this.drawSky(ctx);
    this.drawMountains(ctx);
    this.drawHills(ctx, scrollOffset);
    this.drawClouds(ctx);
  }
}
