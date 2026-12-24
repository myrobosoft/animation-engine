import type { Character, Easing } from './types';

const RAD_TO_DEG = 180 / Math.PI;
const SPINE_VERSION = '4.2.0';

export type SpineCurve = 'stepped' | 'linear' | number[];

export interface SpineBone {
  name: string;
  parent?: string;
  length?: number;
  x: number;
  y: number;
  rotation: number;
}

export interface SpineRotateKey {
  time: number;
  angle: number;
  curve?: SpineCurve;
}

export interface SpineTranslateKey {
  time: number;
  x: number;
  y: number;
  curve?: SpineCurve;
}

export interface SpineSlot {
  name: string;
  bone: string;
  attachment?: string;
}

export interface SpineSkinAttachment {
  x: number;
  y: number;
  rotation: number;
  scaleX: number;
  scaleY: number;
  width: number;
  height: number;
}

export interface SpineAnimation {
  bones: Record<string, { rotate?: SpineRotateKey[]; translate?: SpineTranslateKey[] }>;
}

export interface SpineSkeleton {
  skeleton: { spine: string; fps: number; images: string };
  bones: SpineBone[];
  slots: SpineSlot[];
  skins: { name: string; attachments: Record<string, Record<string, SpineSkinAttachment>> }[];
  animations: Record<string, SpineAnimation>;
}

function round(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function curveFor(easing: Easing | string): SpineCurve | undefined {
  const type = typeof easing === 'string' ? easing : easing.type;
  if (type === 'linear' || type === 'stepped') return undefined;
  if (type === 'bezier' && typeof easing === 'object' && easing.bezier) {
    const b = easing.bezier;
    return [round(b.x1), round(b.y1), round(b.x2), round(b.y2)];
  }
  if (type === 'easeIn') return [0.42, 0, 1, 1];
  if (type === 'easeOut') return [0, 0, 0.58, 1];
  return [0.42, 0, 0.58, 1]; // easeInOut
}

function buildBones(character: Character): SpineBone[] {
  const result: SpineBone[] = [];
  const visited = new Set<string>();
  const { bones } = character;

  const visit = (boneId: string, parentWorldRotation: number, parentLength: number) => {
    const bone = bones[boneId];
    if (!bone || visited.has(boneId)) return;
    visited.add(boneId);

    const parentBone = bone.parentId && bones[bone.parentId] ? bones[bone.parentId] : null;
    let x: number;
    let y: number;
    if (!parentBone) {
      x = bone.position.x;
      y = -bone.position.y;
    } else {
      // در مدل ما position نسبت به انتهای استخوان والد و در محورهای جهانی است؛
      // در Spine باید نسبت به مبدأ والد و در مختصات محلی (با Y رو به بالا) باشد.
      const vx = parentLength + bone.position.x;
      const vy = -bone.position.y;
      const back = -parentWorldRotation * (Math.PI / 180);
      x = vx * Math.cos(back) - vy * Math.sin(back);
      y = vx * Math.sin(back) + vy * Math.cos(back);
    }

    const rotation = -bone.angle * RAD_TO_DEG;
    const entry: SpineBone = {
      name: boneId,
      ...(parentBone ? { parent: parentBone.id } : {}),
      ...(bone.length > 0 ? { length: round(bone.length) } : {}),
      x: round(x),
      y: round(y),
      rotation: round(rotation),
    };
    result.push(entry);

    const worldRotation = (parentBone ? parentWorldRotation : 0) + rotation;
    for (const child of Object.values(bones)) {
      if (child.parentId === boneId) visit(child.id, worldRotation, bone.length);
    }
  };

  const root = bones[character.rootBoneId];
  if (root) visit(root.id, 0, 0);
  // استخوان‌های یتیم یا خارج از درخت ریشه هم از دست نروند
  for (const bone of Object.values(bones)) {
    if (!visited.has(bone.id)) visit(bone.id, 0, 0);
  }
  return result;
}

function buildSlotsAndSkins(character: Character): {
  slots: SpineSlot[];
  skins: SpineSkeleton['skins'];
} {
  const slots: SpineSlot[] = [];
  const attachments: Record<string, Record<string, SpineSkinAttachment>> = {};

  for (const bone of Object.values(character.bones)) {
    if (!bone.sprite) continue;
    const slotName = `${bone.id}_slot`;
    const imageId = bone.sprite.imageId;
    slots.push({ name: slotName, bone: bone.id, attachment: imageId });
    attachments[slotName] = {
      [imageId]: {
        x: round(bone.sprite.offset.x),
        y: round(-bone.sprite.offset.y),
        rotation: round(-bone.sprite.rotation * RAD_TO_DEG),
        scaleX: round(bone.sprite.scale),
        scaleY: round(bone.sprite.scale),
        width: 32,
        height: 32,
      },
    };
  }

  return { slots, skins: [{ name: 'default', attachments }] };
}

function buildAnimations(character: Character): Record<string, SpineAnimation> {
  const animations: Record<string, SpineAnimation> = {};

  for (const clip of Object.values(character.clips)) {
    const boneTracks: SpineAnimation['bones'] = {};
    for (const [boneId, bone] of Object.entries(character.bones)) {
      const rotate: SpineRotateKey[] = [];
      const translate: SpineTranslateKey[] = [];

      clip.keyframes.forEach((keyframe, index) => {
        const pose = keyframe.poses[boneId];
        if (!pose) return;
        const curve = index < clip.keyframes.length - 1 ? curveFor(keyframe.easing) : undefined;
        rotate.push({
          time: round(keyframe.time),
          angle: round(-(pose.angle - bone.angle) * RAD_TO_DEG),
          ...(curve ? { curve } : {}),
        });
        const dx = round(pose.position.x - bone.position.x);
        const dy = round(-(pose.position.y - bone.position.y));
        if (dx !== 0 || dy !== 0) {
          translate.push({
            time: round(keyframe.time),
            x: dx,
            y: dy,
            ...(curve ? { curve } : {}),
          });
        }
      });

      if (rotate.length > 0 || translate.length > 0) {
        boneTracks[boneId] = {
          ...(rotate.length > 0 ? { rotate } : {}),
          ...(translate.length > 0 ? { translate } : {}),
        };
      }
    }
    if (Object.keys(boneTracks).length > 0) {
      animations[clip.id] = { bones: boneTracks };
    }
  }

  return animations;
}

/** یک کاراکتر را به فرمت Spine JSON 4.2 تبدیل می‌کند. */
export function buildSpineSkeleton(character: Character): SpineSkeleton {
  const { slots, skins } = buildSlotsAndSkins(character);
  return {
    skeleton: { spine: SPINE_VERSION, fps: 30, images: './images/' },
    bones: buildBones(character),
    slots,
    skins,
    animations: buildAnimations(character),
  };
}

export function exportToSpineJSON(character: Character): string {
  return JSON.stringify(buildSpineSkeleton(character), null, 2);
}

/** کاراکتر مشخص‌شده (یا کاراکتر فعال/اول پروژه) را به JSON رشته‌ای Spine خروجی می‌دهد. */
export function exportProjectToSpineJSON(project: { characters: Character[]; activeCharacterId?: string }, characterId?: string): string {
  const character =
    (characterId ? project.characters.find((c) => c.id === characterId) : undefined) ??
    project.characters.find((c) => c.id === project.activeCharacterId) ??
    project.characters[0];
  if (!character) throw new Error('هیچ کاراکتری برای خروجی Spine وجود ندارد');
  return exportToSpineJSON(character);
}
