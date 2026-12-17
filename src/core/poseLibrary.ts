import type { Character } from './types';
import type { SampledPose } from './animation';

/** یک pose نسبت به pose پایه‌ی کاراکتر ساخته می‌شه (delta) */
export type PoseTemplate = Record<string, { angle: number; position?: { x: number; y: number } }>;

const templates: Record<string, PoseTemplate> = {
  idle: {
    // تقریباً هیچ تغییری — pose پایه
  },
  walk: {
    armL: { angle: 1.3 },
    armR: { angle: -0.4 },
    legL: { angle: 1.2 },
    legR: { angle: 1.9 },
  },
  run: {
    spine: { angle: -1.35 },
    armL: { angle: 1.8 },
    armR: { angle: 0.3 },
    legL: { angle: 0.9 },
    legR: { angle: 2.2 },
  },
  jump: {
    spine: { angle: -1.2 },
    armL: { angle: 1.9 },
    armR: { angle: 1.9 },
    legL: { angle: 1.0 },
    legR: { angle: 1.0 },
  },
  wave: {
    armR: { angle: 0.3 },
    armL: { angle: 2.8 },
  },
};

export function applyPoseTemplate(
  character: Character,
  templateName: string
): Record<string, SampledPose> {
  const template = templates[templateName] ?? {};
  const out: Record<string, SampledPose> = {};

  // از pose پایه‌ی bones شروع کن
  for (const [id, bone] of Object.entries(character.bones)) {
    out[id] = { angle: bone.angle, position: { ...bone.position } };
  }

  // template رو روی bones اعمال کن (angle نسبت به والد)
  for (const [id, delta] of Object.entries(template)) {
    if (out[id]) {
      out[id] = {
        angle: delta.angle,   // absolute angle نسبت به والد
        position: delta.position ?? out[id].position,
      };
    }
  }

  return out;
}

export function listTemplates(): string[] {
  return Object.keys(templates);
}