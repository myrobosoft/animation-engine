import type { Bone, Vec2 } from './types';

export interface WorldBone {
  id: string;
  parentId: string | null;
  start: Vec2;
  end: Vec2;
  angleWorld: number;
  length: number;
}

export interface BonePoseInput {
  angle?: number;
  position?: Vec2;
}

export function computeWorldBones(
  bones: Record<string, Bone>,
  rootId: string,
  poseOverrides: Record<string, BonePoseInput> = {}
): Record<string, WorldBone> {
  const result: Record<string, WorldBone> = {};

  const visit = (boneId: string, parentWorldAngle: number, parentEnd: Vec2) => {
    const bone = bones[boneId];
    if (!bone || result[boneId]) return;

    const override = poseOverrides[boneId];
    const angle = override?.angle ?? bone.angle;
    const pos = override?.position ?? bone.position;

    let start: Vec2;
    let angleWorld: number;

    if (bone.parentId === null || !bones[bone.parentId]) {
      start = { x: pos.x, y: pos.y };
      angleWorld = angle;
    } else {
      start = { x: parentEnd.x + pos.x, y: parentEnd.y + pos.y };
      angleWorld = parentWorldAngle + angle;
    }

    const end: Vec2 = {
      x: start.x + Math.cos(angleWorld) * bone.length,
      y: start.y + Math.sin(angleWorld) * bone.length,
    };

    result[boneId] = {
      id: boneId,
      parentId: bone.parentId,
      start,
      end,
      angleWorld,
      length: bone.length,
    };

    for (const childId of Object.keys(bones)) {
      if (bones[childId].parentId === boneId) {
        visit(childId, angleWorld, end);
      }
    }
  };

  visit(rootId, 0, { x: 0, y: 0 });
  return result;
}

/**
 * پیدا کردن استخوانی که یک نقطه (world-space, نسبت به ریشه) نزدیک‌ترین انتهای اونه.
 * برای درگ مفصل‌ها استفاده می‌شه.
 */
export function pickBoneBySegment(world: Record<string, WorldBone>, point: Vec2, radius: number): string | null {
  let nearestId: string | null = null;
  let nearestDistance = radius;
  for (const { id, start, end } of Object.values(world)) {
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const lengthSquared = dx * dx + dy * dy;
    if (lengthSquared === 0) continue;
    const projection = ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared;
    const segmentPosition = Math.max(0, Math.min(1, projection));
    const distance = Math.hypot(point.x - start.x - segmentPosition * dx, point.y - start.y - segmentPosition * dy);
    if (distance >= nearestDistance) continue;
    nearestId = id;
    nearestDistance = distance;
  }
  return nearestId;
}

export function pickBoneByJoint(
  world: Record<string, WorldBone>,
  point: Vec2,
  radius: number
): { boneId: string; joint: 'start' | 'end' } | null {
  let best: { boneId: string; joint: 'start' | 'end'; d: number } | null = null;

  for (const b of Object.values(world)) {
    if (b.length === 0) continue;
    const dEnd = Math.hypot(b.end.x - point.x, b.end.y - point.y);
    if (dEnd < radius && (!best || dEnd < best.d)) {
      best = { boneId: b.id, joint: 'end', d: dEnd };
    }
    const dStart = Math.hypot(b.start.x - point.x, b.start.y - point.y);
    if (dStart < radius && (!best || dStart < best.d)) {
      best = { boneId: b.id, joint: 'start', d: dStart };
    }
  }

  return best ? { boneId: best.boneId, joint: best.joint } : null;
}// Skeleton class
