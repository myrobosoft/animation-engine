import * as PIXI from 'pixi.js';
import type { SceneEvent } from '../core/events';

/**
 * افکت‌های بصری: flash, shake, fade, particles
 * این کلاس یک لایه‌ی overlay روی کل صحنه می‌سازد.
 */
export class EventRenderer {
  private flashGfx = new PIXI.Graphics();
  private particleGfx = new PIXI.Graphics();
  private container: PIXI.Container;
  private particles: { x: number; y: number; vx: number; vy: number; life: number; maxLife: number }[] = [];

  constructor(container: PIXI.Container) {
    this.container = container;
    this.container.addChild(this.particleGfx);
    this.container.addChild(this.flashGfx);
  }

  /** برای shake — افست تصادفی روی worldContainer */
  getShakeOffset(
    activeEffects: { event: SceneEvent; elapsed: number }[]
  ): { x: number; y: number } {
    let ox = 0, oy = 0;
    for (const eff of activeEffects) {
      if (eff.event.effectKind !== 'shake') continue;
      const dur = eff.event.duration ?? 0.5;
      const p = Math.min(1, eff.elapsed / dur);
      const intensity = (eff.event.intensity ?? 0.8) * (1 - p);
      const seed = Math.floor(eff.elapsed * 60);
      const rx = Math.sin(seed * 13.17) * intensity * 20;
      const ry = Math.cos(seed * 7.31) * intensity * 20;
      ox += rx; oy += ry;
    }
    return { x: ox, y: oy };
  }

  /** رندر افکت‌های overlay */
  render(
    activeEffects: { event: SceneEvent; elapsed: number }[],
    viewWidth: number,
    viewHeight: number,
    dt: number
  ): void {
    this.flashGfx.clear();

    for (const eff of activeEffects) {
      const evt = eff.event;
      const dur = evt.duration ?? 0.5;
      const p = Math.max(0, Math.min(1, eff.elapsed / dur));
      const intensity = evt.intensity ?? 0.8;
      const color = evt.color ?? 0xffffff;

      if (evt.effectKind === 'flash') {
        // flash: یک rectangle که ناگهان ظاهر و محو می‌شود
        const alpha = intensity * (1 - p) * (1 - p); // ease-out
        this.flashGfx.rect(0, 0, viewWidth, viewHeight);
        this.flashGfx.fill({ color, alpha });
      } else if (evt.effectKind === 'fade') {
        // fade: از سیاه به شفاف یا برعکس
        const alpha = intensity * (1 - p);
        this.flashGfx.rect(0, 0, viewWidth, viewHeight);
        this.flashGfx.fill({ color, alpha });
      } else if (evt.effectKind === 'particles') {
        // spawn ذرات در اولین فریم
        if (eff.elapsed < dt * 1.5) {
          const count = Math.floor(20 * intensity);
          const cx = evt.targetX ?? viewWidth / 2;
          const cy = evt.targetY ?? viewHeight / 2;
          for (let i = 0; i < count; i++) {
            const angle = (Math.PI * 2 * i) / count + Math.random() * 0.3;
            const speed = 80 + Math.random() * 200;
            this.particles.push({
              x: cx,
              y: cy,
              vx: Math.cos(angle) * speed,
              vy: Math.sin(angle) * speed,
              life: 0,
              maxLife: 0.8 + Math.random() * 0.6,
            });
          }
        }
      }
    }

    // آپدیت ذرات
    this.particleGfx.clear();
    const toRemove: number[] = [];
    for (let i = 0; i < this.particles.length; i++) {
      const pt = this.particles[i];
      pt.life += dt;
      if (pt.life > pt.maxLife) { toRemove.push(i); continue; }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 300 * dt; // gravity
      const alpha = 1 - pt.life / pt.maxLife;
      const size = 3 + 3 * alpha;
      // رنگ پیش‌فرض (نارنجی) — می‌شه از evt.color استفاده کرد
      this.particleGfx.circle(pt.x, pt.y, size);
      this.particleGfx.fill({ color: 0xffcc44, alpha });
    }
    for (let i = toRemove.length - 1; i >= 0; i--) {
      this.particles.splice(toRemove[i], 1);
    }
  }

  clear(): void {
    this.flashGfx.clear();
    this.particleGfx.clear();
    this.particles = [];
  }
}
