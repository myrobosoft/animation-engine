import type { Bone, IKChain } from './types';
import type { WorldBone } from './skeleton';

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

  // زاویه‌ی جهانی upper
  const upperWorldAngle = targetAngle - angleA;

  // زاویه‌ی جهانی lower (به سمت target)
  const cosB = (l1 * l1 + l2 * l2 - dist * dist) / (2 * l1 * l2);
  const cosB2 = Math.max(-1, Math.min(1, cosB));
  const angleB = Math.acos(cosB2);
  const lowerWorldAngle = upperWorldAngle + (Math.PI - angleB);

  // تبدیل به زاویه‌ی نسبی
  const upperParentAngle = upper.parentId && worldBones[upper.parentId]
    ? worldBones[upper.parentId].angleWorld : 0;
  const lowerParentAngle = upperWorldAngle;

  result[upperId] = upperWorldAngle - upperParentAngle;
  result[lowerId] = lowerWorldAngle - lowerParentAngle;

  return result;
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
    });
  }
  if (hasLegR) {
    chains.push({
      id: 'ik_legR',
      name: 'پای راست',
      boneIds: ['legR', 'legLowerR'],
      endBoneId: 'legLowerR',
      enabled: true,
    });
  }
  return chains;
}