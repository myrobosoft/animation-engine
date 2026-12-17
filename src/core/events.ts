import type { Scene } from './types';

/**
 * انواع event:
 * - sound: پخش صدا در زمان مشخص
 * - effect: افکت بصری (flash, shake, particle)
 * - action: اجرای یک تابع سفارشی (فعلاً پشتیبانی نمی‌شود)
 */
export type SceneEventType = 'sound' | 'effect';

export type EffectKind = 'flash' | 'shake' | 'fade' | 'particles';

export interface SceneEvent {
  id: string;
  type: SceneEventType;
  name: string;
  time: number;
  /** asset id در project.assets (برای sound) */
  assetId?: string;
  /** برای effect */
  effectKind?: EffectKind;
  /** مدت اجرا (ثانیه) — برای effect */
  duration?: number;
  /** شدت (0..1) */
  intensity?: number;
  /** رنگ (hex) برای flash/fade/particles */
  color?: number;
  /** مختصات هدف (برای particles) */
  targetX?: number;
  targetY?: number;
}

export function createSoundEvent(
  name: string,
  time: number,
  assetId: string
): SceneEvent {
  return {
    id: `evt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    type: 'sound',
    name,
    time,
    assetId,
  };
}

export function createEffectEvent(
  name: string,
  time: number,
  kind: EffectKind,
  duration = 0.5,
  intensity = 0.8,
  color = 0xffffff
): SceneEvent {
  return {
    id: `evt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    type: 'effect',
    name,
    time,
    effectKind: kind,
    duration,
    intensity,
    color,
  };
}

export function sortEvents(events: SceneEvent[]): SceneEvent[] {
  return [...events].sort((a, b) => a.time - b.time);
}

/**
 * eventهایی که در بازه‌ی [from, to] فعال هستند
 * (برای تشخیص شروع event در هنگام پخش)
 */
export function eventsInRange(
  events: SceneEvent[],
  from: number,
  to: number
): SceneEvent[] {
  if (to < from) return [];
  return events.filter((e) => e.time >= from && e.time < to);
}
