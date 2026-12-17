import type { Bone, IKChain } from './types';
import { computeWorldBones, type WorldBone } from './skeleton';

function clampAngle(value: number, bone: Bone | undefined): number {
  const c = bone?.constraint;
  if (!c) return value;
  let out = value;
  if (typeof c.minAngle === 'number') out = Math.max(c.minAngle, out);
  if (typeof c.maxAngle === 'number') out = Math.min(c.maxAngle, out);
  return out;
}

function findRootId(bones: Record<string, Bone>, boneId: string): string {
  let current = bones[boneId];
  while (current && current.parentId && bones[current.parentId]) {
    current = bones[current.parentId];
  }
  return current?.id ?? boneId;
}

/**
 * Two-bone IK solver — CCD ساده برای ۲ استخوان
 * ورودی: worldBones (با pose فعلی)، هدف (target)، طول استخوان‌ها
 * خروجی: زاویه‌ی جدید برای هر دو استخوان (نسبت به والد)
 */
export function solveTwoBoneIK(
  worldBones: Record<string, WorldBone>,
  chain: IKChain,
  target: { x: number; y: number },
  bones: Record<string, Bone>
): Record<string, number> {
  const result: Record<string, number> = {};
  if (!chain.enabled || chain.boneIds.length < 2) return result;

  const [upperId, lowerId] = chain.boneIds;
  const upper = worldBones[upperId];
  const lower = worldBones[lowerId];
  if (!upper || !lower) return result;

  const l1 = upper.length;
  const l2 = lower.length;

  // فاصله‌ی مفصل بالایی تا target
  const dx = target.x - upper.start.x;
  const dy = target.y - upper.start.y;
  let dist = Math.hypot(dx, dy);

  // clamp برای جلوگیری از خطای مثلثاتی
  const minDist = Math.abs(l1 - l2) + 0.001;
  const maxDist = l1 + l2 - 0.001;
  dist = Math.max(minDist, Math.min(maxDist, dist));

  // زاویه‌ی target نسبت به مفصل بالایی
  const targetAngle = Math.atan2(dy, dx);

  // قانون کسینوس برای زاویه‌ی داخلی
  const cosA = (l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist);
  const cosA2 = Math.max(-1, Math.min(1, cosA));
  const angleA = Math.acos(cosA2);  // زاویه‌ی بین upper و خط به target

  // جهت خمیدگی: پیش‌فرض منفی؛ در صورت وجود pole سمت آن انتخاب می‌شود
  let bendSign = -1;
  if (chain.pole) {
    const cross =
      (target.x - upper.start.x) * (chain.pole.y - upper.start.y) -
      (target.y - upper.start.y) * (chain.pole.x - upper.start.x);
    bendSign = cross >= 0 ? 1 : -1;
  }

  // زاویه‌ی جهانی upper
  const upperWorldAngle = targetAngle + bendSign * angleA;

  // زاویه‌ی جهانی lower (به سمت target)
  const cosB = (l1 * l1 + l2 * l2 - dist * dist) / (2 * l1 * l2);
  const cosB2 = Math.max(-1, Math.min(1, cosB));
  const angleB = Math.acos(cosB2);
  const lowerWorldAngle = upperWorldAngle + (Math.PI - angleB);

  // تبدیل به زاویه‌ی نسبی
  const upperParentAngle = upper.parentId && worldBones[upper.parentId]
    ? worldBones[upper.parentId].angleWorld : 0;
  const lowerParentAngle = upperWorldAngle;

  result[upperId] = clampAngle(upperWorldAngle - upperParentAngle, bones[upperId]);
  result[lowerId] = clampAngle(lowerWorldAngle - lowerParentAngle, bones[lowerId]);

  return result;
}

/**
 * CCD IK برای زنجیره‌های دلخواه (۲ استخوان یا بیشتر).
 * هر مفصل از انتها به ریشه به سمت target می‌چرخد و محدودیت‌های زاویه اعمال می‌شوند.
 */
export function solveCCDIK(
  worldBones: Record<string, WorldBone>,
  chain: IKChain,
  target: { x: number; y: number },
  bones: Record<string, Bone>
): Record<string, number> {
  const result: Record<string, number> = {};
  if (!chain.enabled || chain.boneIds.length < 2) return result;

  const firstId = chain.boneIds[0];
  const first = worldBones[firstId];
  if (!first) return result;

  const rootId = findRootId(bones, firstId);
  const overrides: Record<string, { angle?: number; position?: { x: number; y: number } }> = {};
  for (const id of chain.boneIds) {
    const bone = bones[id];
    if (bone) overrides[id] = { angle: bone.angle, position: { ...bone.position } };
  }

  // با pole، زنجیره را کمی به سمت دلخواه خم می‌کنیم تا CCD به سمت درست همگرا شود
  if (chain.pole) {
    const cross =
      (target.x - first.start.x) * (chain.pole.y - first.start.y) -
      (target.y - first.start.y) * (chain.pole.x - first.start.x);
    const bias = cross >= 0 ? 0.15 : -0.15;
    overrides[firstId].angle = (overrides[firstId].angle ?? 0) + bias;
  }

  const iterations = chain.iterations ?? 12;
  let world = computeWorldBones(bones, rootId, overrides);

  for (let iter = 0; iter < iterations; iter++) {
    for (let i = chain.boneIds.length - 1; i >= 0; i--) {
      const boneId = chain.boneIds[i];
      const boneWorld = world[boneId];
      const endBone = world[chain.endBoneId];
      if (!boneWorld || !endBone) continue;

      const toEnd = Math.atan2(endBone.end.y - boneWorld.start.y, endBone.end.x - boneWorld.start.x);
      const toTarget = Math.atan2(target.y - boneWorld.start.y, target.x - boneWorld.start.x);
      const delta = toTarget - toEnd;

      const parentAngle = boneWorld.parentId && world[boneWorld.parentId]
        ? world[boneWorld.parentId].angleWorld
        : 0;
      const currentRelative = boneWorld.angleWorld - parentAngle;
      const nextRelative = clampAngle(currentRelative + delta, bones[boneId]);
      overrides[boneId] = { ...(overrides[boneId] ?? {}), angle: nextRelative };

      world = computeWorldBones(bones, rootId, overrides);
    }

    const endBone = world[chain.endBoneId];
    if (endBone && Math.hypot(endBone.end.x - target.x, endBone.end.y - target.y) < 0.5) break;
  }

  for (const id of chain.boneIds) {
    result[id] = overrides[id]?.angle ?? bones[id]?.angle ?? 0;
  }
  return result;
}

/** انتخاب خودکار حل‌کننده بر اساس نوع زنجیره */
export function solveIK(
  worldBones: Record<string, WorldBone>,
  chain: IKChain,
  target: { x: number; y: number },
  bones: Record<string, Bone>
): Record<string, number> {
  if (chain.solver === 'ccd' || chain.boneIds.length > 2) {
    return solveCCDIK(worldBones, chain, target, bones);
  }
  return solveTwoBoneIK(worldBones, chain, target, bones);
}

/**
 * یک زنجیره IK دو استخوانی پیش‌فرض برای پا بساز
 */
export function createDefaultLegChains(bones: Record<string, Bone>): IKChain[] {
  const hasLegL = bones['legL'] && bones['legLowerL'];
  const hasLegR = bones['legR'] && bones['legLowerR'];
  const chains: IKChain[] = [];

  if (hasLegL) {
    chains.push({
      id: 'ik_legL',
      name: 'پای چپ',
      boneIds: ['legL', 'legLowerL'],
      endBoneId: 'legLowerL',
      enabled: true,
      solver: 'twoBone',
    });
  }
  if (hasLegR) {
    chains.push({
      id: 'ik_legR',
      name: 'پای راست',
      boneIds: ['legR', 'legLowerR'],
      endBoneId: 'legLowerR',
      enabled: true,
      solver: 'twoBone',
    });
  }
  return chains;
}
