import type {
  Scene, SceneObject, SceneCharacterObject, PathKeyframe, Easing
} from './types';
import { ease } from './animation';

export interface ObjectWorldTransform {
  x: number;
  y: number;
  scale: number;
  flipX: boolean;
}

/**
 * موقعیت یک آبجکت در زمان t (بر اساس path)
 */
export function sampleObjectPath(
  obj: SceneCharacterObject,
  time: number
): ObjectWorldTransform {
  const base: ObjectWorldTransform = {
    x: obj.transform.x,
    y: obj.transform.y,
    scale: obj.transform.scale,
    flipX: obj.transform.flipX,
  };

  const path = obj.path;
  if (!path || path.length === 0) return base;
  if (path.length === 1) return { ...base, x: path[0].x, y: path[0].y };

  const sorted = [...path].sort((a, b) => a.time - b.time);

  if (time <= sorted[0].time) {
    return { ...base, x: sorted[0].x, y: sorted[0].y };
  }
  if (time >= sorted[sorted.length - 1].time) {
    const last = sorted[sorted.length - 1];
    return { ...base, x: last.x, y: last.y };
  }

  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i];
    const b = sorted[i + 1];
    if (time >= a.time && time <= b.time) {
      const span = b.time - a.time || 1;
      const t = ease((time - a.time) / span, a.easing);
      const x = a.x + (b.x - a.x) * t;
      const y = a.y + (b.y - a.y) * t;
      // جهت حرکت (flipX) از اختلاف x
      let flipX = base.flipX;
      if (Math.abs(b.x - a.x) > 1) flipX = b.x < a.x;
      return { x, y, scale: base.scale, flipX };
    }
  }
  return base;
}

export function addPathKeyframe(
  obj: SceneCharacterObject,
  kf: PathKeyframe
): void {
  const existing = obj.path.findIndex((k) => Math.abs(k.time - kf.time) < 0.001);
  if (existing >= 0) obj.path[existing] = kf;
  else obj.path.push(kf);
  obj.path.sort((a, b) => a.time - b.time);
}

export function getActiveScene(scene: Scene): Scene {
  return scene;
}

/**
 * برای پیک کردن آبجکت با کلیک: آبجکتی که نقطه داخلش باشه
 */
export function hitTestObject(
  obj: SceneObject,
  point: { x: number; y: number },
  time: number
): boolean {
  if (obj.type === 'map') {
    return (
      point.x >= 0 && point.x <= obj.width &&
      point.y >= 0 && point.y <= obj.height
    );
  }
  if (obj.type === 'level') {
    const cy = obj.kind === 'enemy' ? obj.y - 14 : obj.kind === 'spawn' ? obj.y - 22 : obj.y;
    return Math.hypot(point.x - obj.x, point.y - cy) < 30;
  }
  // کاراکتر: یک دایره‌ی قابل کلیک به شعاع 40 در اطراف پاش
  const t = sampleObjectPath(obj, time);
  const dx = point.x - t.x;
  const dy = point.y - (t.y - 40);
  return Math.hypot(dx, dy) < 60;
}

export function sortObjectsByZ(objects: SceneObject[]): SceneObject[] {
  return [...objects].sort((a, b) => a.zIndex - b.zIndex);
}