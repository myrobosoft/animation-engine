import type { AnimationClip, Keyframe, Pose, Easing, BezierHandle } from './types';

export interface SampledPose {
  angle: number;
  position: { x: number; y: number };
}

/** ✨ easing با پشتیبانی از bezier سفارشی */
export function ease(t: number, easing: Easing | string): number {
  // سازگاری با string قدیمی
  const type = typeof easing === 'string' ? easing : easing.type;
  const clamped = Math.max(0, Math.min(1, t));

  if (type === 'linear') return clamped;
  if (type === 'easeInOut') return clamped * clamped * (3 - 2 * clamped);
  if (type === 'easeIn') return clamped * clamped;
  if (type === 'easeOut') return 1 - (1 - clamped) * (1 - clamped);

  if (type === 'bezier' && typeof easing === 'object' && easing.bezier) {
    return cubicBezier(clamped, easing.bezier);
  }
  // fallback
  return clamped * clamped * (3 - 2 * clamped);
}

/**
 * Cubic bezier easing — مثل CSS cubic-bezier()
 * نقاط: (0,0) → (x1,y1) → (x2,y2) → (1,1)
 * با Newton-Raphson برای پیدا کردن t از x
 */
function cubicBezier(t: number, b: BezierHandle): number {
  const { x1, y1, x2, y2 } = b;
  // solve x(t) = target
  let lo = 0, hi = 1, mid = t;
  for (let i = 0; i < 20; i++) {
    mid = (lo + hi) / 2;
    const x = bezierPoint(mid, x1, x2);
    if (x < t) lo = mid;
    else hi = mid;
  }
  return bezierPoint(mid, y1, y2);
}

function bezierPoint(t: number, p1: number, p2: number): number {
  const inv = 1 - t;
  return 3 * inv * inv * t * p1 + 3 * inv * t * t * p2 + t * t * t;
}

export function findKeyframePair(
  clip: AnimationClip,
  time: number
): { k1: Keyframe; k2: Keyframe; alpha: number } {
  const kfs = clip.keyframes;
  if (kfs.length === 0) throw new Error('Clip has no keyframes');
  if (kfs.length === 1) return { k1: kfs[0], k2: kfs[0], alpha: 0 };

  let t = time;
  if (clip.loop) {
    t = t % clip.duration;
    if (t < 0) t += clip.duration;
  } else {
    t = Math.max(0, Math.min(t, clip.duration));
  }

  for (let i = 0; i < kfs.length - 1; i++) {
    const a = kfs[i];
    const b = kfs[i + 1];
    if (t >= a.time && t <= b.time) {
      const span = b.time - a.time || 1;
      return { k1: a, k2: b, alpha: (t - a.time) / span };
    }
  }

  const last = kfs[kfs.length - 1];
  const first = kfs[0];
  if (clip.loop && t > last.time) {
    const span = clip.duration - last.time + first.time || 1;
    const elapsed = t - last.time;
    return { k1: last, k2: first, alpha: elapsed / span };
  }
  return { k1: last, k2: last, alpha: 0 };
}

export function sampleClip(
  clip: AnimationClip,
  time: number
): Record<string, SampledPose> {
  const { k1, k2, alpha } = findKeyframePair(clip, time);
  const e = ease(alpha, k1.easing);
  const out: Record<string, SampledPose> = {};

  const allBoneIds = new Set([
    ...Object.keys(k1.poses),
    ...Object.keys(k2.poses),
  ]);

  for (const boneId of allBoneIds) {
    const p1 = k1.poses[boneId];
    const p2 = k2.poses[boneId];
    if (!p1 || !p2) {
      const p = p1 ?? p2!;
      out[boneId] = { angle: p.angle, position: { ...p.position } };
      continue;
    }
    out[boneId] = {
      angle: p1.angle + (p2.angle - p1.angle) * e,
      position: {
        x: p1.position.x + (p2.position.x - p1.position.x) * e,
        y: p1.position.y + (p2.position.y - p1.position.y) * e,
      },
    };
  }
  return out;
}

export function createKeyframe(
  time: number,
  pose: Record<string, SampledPose | { angle: number; position: { x: number; y: number } }>,
  easing: Easing = { type: 'easeInOut' }
): Keyframe {
  const poses: Record<string, Pose> = {};
  for (const [boneId, p] of Object.entries(pose)) {
    poses[boneId] = { boneId, angle: p.angle, position: { ...p.position } };
  }
  return { time, poses, easing };
}

/** ترکیب دو پوز با وزن w (۰ = from، ۱ = to) با کوتاه‌ترین مسیر زاویه */
export function blendPoses(
  from: Record<string, SampledPose>,
  to: Record<string, SampledPose>,
  weight: number
): Record<string, SampledPose> {
  const w = Math.max(0, Math.min(1, weight));
  const out: Record<string, SampledPose> = {};
  const ids = new Set([...Object.keys(from), ...Object.keys(to)]);

  for (const id of ids) {
    const a = from[id];
    const b = to[id];
    if (!a && b) {
      out[id] = { angle: b.angle, position: { ...b.position } };
      continue;
    }
    if (a && !b) {
      out[id] = { angle: a.angle, position: { ...a.position } };
      continue;
    }
    if (!a || !b) continue;

    let diff = b.angle - a.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;

    out[id] = {
      angle: a.angle + diff * w,
      position: {
        x: a.position.x + (b.position.x - a.position.x) * w,
        y: a.position.y + (b.position.y - a.position.y) * w,
      },
    };
  }
  return out;
}
