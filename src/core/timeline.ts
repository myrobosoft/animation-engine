import type { AnimationClip, Keyframe, Pose } from './types';

const EPSILON = 1e-6;

export interface KeyframeCell {
  keyframeIndex: number;
  time: number;
  /** پوز این استخوان نسبت به کی‌فریم قبلی همان استخوان تغییر کرده است */
  changed: boolean;
}

export interface KeyframeRow {
  boneId: string;
  cells: KeyframeCell[];
}

export function clampTime(time: number, duration: number): number {
  if (!Number.isFinite(time)) return 0;
  return Math.min(Math.max(duration, 0), Math.max(0, time));
}

export function snapTime(time: number, step: number): number {
  if (!Number.isFinite(step) || step <= 0) return time;
  return Math.round(time / step) * step;
}

export function timeToX(time: number, pixelsPerSecond: number): number {
  return time * pixelsPerSecond;
}

export function xToTime(x: number, pixelsPerSecond: number): number {
  if (!Number.isFinite(pixelsPerSecond) || pixelsPerSecond <= 0) return 0;
  return x / pixelsPerSecond;
}

export function pixelsPerSecondToFit(duration: number, width: number, min = 8, max = 4000): number {
  if (!Number.isFinite(duration) || duration <= 0 || !Number.isFinite(width) || width <= 0) return 120;
  return Math.min(max, Math.max(min, width / duration));
}

/** زمان کی‌فریم را تغییر می‌دهد، به بازهٔ کلیپ محدود می‌کند و ترتیب را دوباره می‌سازد */
export function moveKeyframe(clip: AnimationClip, keyframeIndex: number, time: number): Keyframe | null {
  const keyframe = clip.keyframes[keyframeIndex];
  if (!keyframe) return null;
  keyframe.time = clampTime(time, clip.duration);
  clip.keyframes.sort((a, b) => a.time - b.time);
  return keyframe;
}

export function posesEqual(a: Pose | undefined, b: Pose | undefined): boolean {
  if (!a || !b) return a === b;
  return (
    Math.abs(a.angle - b.angle) < EPSILON &&
    Math.abs(a.position.x - b.position.x) < EPSILON &&
    Math.abs(a.position.y - b.position.y) < EPSILON
  );
}

export function buildKeyframeRows(clip: AnimationClip): KeyframeRow[] {
  const boneIds = new Set<string>();
  for (const keyframe of clip.keyframes) {
    for (const boneId of Object.keys(keyframe.poses)) boneIds.add(boneId);
  }

  return [...boneIds].sort().map((boneId) => {
    const cells: KeyframeCell[] = [];
    let previous: Pose | undefined;
    clip.keyframes.forEach((keyframe, keyframeIndex) => {
      const pose = keyframe.poses[boneId];
      if (!pose) return;
      cells.push({ keyframeIndex, time: keyframe.time, changed: !posesEqual(previous, pose) });
      previous = pose;
    });
    return { boneId, cells };
  });
}
