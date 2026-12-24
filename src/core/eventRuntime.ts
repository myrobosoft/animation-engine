import type { SceneEvent, EffectKind } from './events';

/**
 * Runtime برای پخش eventها در هنگام پخش صحنه.
 * مسئول:
 * - تشخیص گذر از زمان event (crossing)
 * - پخش صدا
 * - نگه‌داری state افکت‌های فعال (برای رندر)
 */

interface ActiveEffect {
  event: SceneEvent;
  startTime: number;
  elapsed: number;
}

export class EventRuntime {
  private audioCache = new Map<string, HTMLAudioElement>();
  private activeEffects: ActiveEffect[] = [];
  private lastTime = 0;
  private getAsset: (id: string) => string | undefined;

  constructor(getAsset: (id: string) => string | undefined) {
    this.getAsset = getAsset;
  }

  /**
   * هر فریم صدا زده می‌شود — زمان قبلی و فعلی.
   * `duration` (اختیاری) برای محاسبهٔ درست زمان سپری‌شده هنگام loop صحنه است.
   */
  update(prevTime: number, time: number, events: SceneEvent[], playing: boolean, duration?: number): void {
    if (playing) {
      // گذر از eventها (از prev تا time)
      for (const evt of events) {
        const crossed = prevTime <= evt.time && evt.time < time;
        // در حالت loop، ممکنه prevTime > time بشه
        const loopCrossed = time < prevTime && (evt.time >= prevTime || evt.time < time);
        if (crossed || loopCrossed) {
          this.fireEvent(evt);
        }
      }
    }

    // آپدیت افکت‌های فعال
    const wrapped = time < prevTime;
    const dt = playing
      ? (wrapped && duration && duration > 0
          ? Math.max(0, duration - prevTime + time)
          : Math.max(0, time - prevTime))
      : 0;
    for (const eff of this.activeEffects) {
      eff.elapsed += dt;
    }
    this.activeEffects = this.activeEffects.filter(
      (e) => (e.event.duration ?? 0.5) > e.elapsed
    );

    this.lastTime = time;
  }

  private fireEvent(evt: SceneEvent): void {
    if (evt.type === 'sound' && evt.assetId) {
      this.playSound(evt.assetId);
    } else if (evt.type === 'effect') {
      this.activeEffects.push({
        event: evt,
        startTime: this.lastTime,
        elapsed: 0,
      });
    }
  }

  private playSound(assetId: string): void {
    let audio = this.audioCache.get(assetId);
    if (!audio) {
      const dataUrl = this.getAsset(assetId);
      if (!dataUrl) return;
      audio = new Audio(dataUrl);
      this.audioCache.set(assetId, audio);
    }
    // rewind و پخش
    try {
      audio.currentTime = 0;
      audio.play().catch((e) => console.warn('[sound] play failed', e));
    } catch (e) {
      console.warn('[sound] error', e);
    }
  }

  getActiveEffects(): ActiveEffect[] {
    return this.activeEffects;
  }

  /** برای رندر افکت در حالت scrub/offline */
  renderEffectAt(event: SceneEvent, elapsed: number): { kind: EffectKind; progress: number; intensity: number } | null {
    const dur = event.duration ?? 0.5;
    if (elapsed < 0 || elapsed > dur) return null;
    return {
      kind: event.effectKind!,
      progress: elapsed / dur,
      intensity: event.intensity ?? 0.8,
    };
  }

  clear(): void {
    this.activeEffects = [];
    this.audioCache.clear();
    this.lastTime = 0;
  }
}
