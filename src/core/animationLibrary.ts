import type { AnimationClip, Character, Easing, Keyframe, Pose } from './types';

type Role = 'armL' | 'armR' | 'foreL' | 'foreR' | 'legL' | 'legR' | 'shinL' | 'shinR' | 'spine' | 'chest' | 'head' | 'root' | 'wingL' | 'wingR';

const ROLE_BONES: Record<Role, string[]> = {
  armL: ['upperArmL', 'armL'],
  armR: ['upperArmR', 'armR'],
  foreL: ['lowerArmL', 'foreArmL'],
  foreR: ['lowerArmR', 'foreArmR'],
  legL: ['upperLegL', 'legL'],
  legR: ['upperLegR', 'legR'],
  shinL: ['lowerLegL', 'shinL'],
  shinR: ['lowerLegR', 'shinR'],
  spine: ['spine'],
  chest: ['chest'],
  head: ['head'],
  root: ['root'],
  wingL: ['wingTopL'],
  wingR: ['wingTopR'],
};

function resolveRoles(character: Character): Partial<Record<Role, string>> {
  const map: Partial<Record<Role, string>> = {};
  for (const role of Object.keys(ROLE_BONES) as Role[]) {
    const found = ROLE_BONES[role].find((id) => character.bones[id]);
    if (found) map[role] = found;
  }
  return map;
}

class PoseWork {
  readonly phase: number;
  readonly angles: Record<string, number>;
  private readonly roles: Partial<Record<Role, string>>;
  constructor(phase: number, base: Record<string, number>, roles: Partial<Record<Role, string>>) {
    this.phase = phase;
    this.angles = { ...base };
    this.roles = roles;
  }
  add(role: Role, delta: number): this {
    const boneId = this.roles[role];
    if (boneId !== undefined) this.angles[boneId] += delta;
    return this;
  }
  set(role: Role, absolute: number): this {
    const boneId = this.roles[role];
    if (boneId !== undefined) this.angles[boneId] = absolute;
    return this;
  }
  /** سینوس فاز (freq=1 یعنی یک چرخه کامل) */
  s(freq = 1, offset = 0): number {
    return Math.sin(this.phase * Math.PI * 2 * freq + offset);
  }
  /** کسینوس فاز */
  c(freq = 1, offset = 0): number {
    return Math.cos(this.phase * Math.PI * 2 * freq + offset);
  }
}

export interface ClipSpec {
  id: string;
  name: string;
  duration: number;
  loop: boolean;
  pose: (w: PoseWork) => void;
}

function baseAngles(character: Character): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [id, b] of Object.entries(character.bones)) out[id] = b.angle;
  return out;
}

function makeKeyframe(time: number, angles: Record<string, number>, character: Character, easing: Easing): Keyframe {
  const poses: Record<string, Pose> = {};
  for (const [id, bone] of Object.entries(character.bones)) {
    poses[id] = { boneId: id, angle: angles[id] ?? bone.angle, position: { ...bone.position } };
  }
  return { time, poses, easing };
}

/** یک کلیپ از روی مشخصات حرکتی (۵ کی‌فریم) برای هر کاراکتری می‌سازد. */
export function buildClipFromSpec(character: Character, spec: ClipSpec): AnimationClip {
  const base = baseAngles(character);
  const roles = resolveRoles(character);
  const keyframes: Keyframe[] = [];
  const steps = 4;
  for (let i = 0; i <= steps; i++) {
    const progress = i / steps;
    const work = new PoseWork(progress % 1, base, roles);
    spec.pose(work);
    const easing: Easing = { type: spec.loop ? 'easeInOut' : i === 0 || i === steps ? 'easeOut' : 'easeInOut' };
    keyframes.push(makeKeyframe(progress * spec.duration, work.angles, character, easing));
  }
  return { id: spec.id, name: spec.name, duration: spec.duration, loop: spec.loop, keyframes };
}

const spec = (
  id: string,
  name: string,
  duration: number,
  loop: boolean,
  pose: (w: PoseWork) => void
): ClipSpec => ({ id, name, duration, loop, pose });

export const EXTRA_CLIP_SPECS: ClipSpec[] = [
  // ─── حرکت و حالت‌ها (۱۰) ───
  spec('idle_breathe', 'Idle Breathe', 2.4, true, (w) => { w.add('spine', 0.04 * w.s(1)).add('head', -0.04 * w.s(1)).add('armL', 0.06 * w.s(1)).add('armR', -0.06 * w.s(1)); }),
  spec('idle_sway', 'Idle Sway', 2.8, true, (w) => { w.add('root', 0.05 * w.s(1)).add('spine', 0.06 * w.c(1)).add('head', -0.05 * w.c(1)); }),
  spec('walk_slow', 'Walk Slow', 1.4, true, (w) => { w.add('legL', 0.4 * w.s(1)).add('legR', -0.4 * w.s(1)).add('armL', -0.25 * w.s(1)).add('armR', 0.25 * w.s(1)).add('spine', 0.03); }),
  spec('walk_fast', 'Walk Fast', 0.85, true, (w) => { w.add('legL', 0.65 * w.s(1)).add('legR', -0.65 * w.s(1)).add('shinL', 0.25 * w.c(1)).add('shinR', -0.25 * w.c(1)).add('armL', -0.5 * w.s(1)).add('armR', 0.5 * w.s(1)); }),
  spec('run_sprint', 'Run Sprint', 0.45, true, (w) => { w.add('spine', 0.3).add('legL', 1.0 * w.s(1)).add('legR', -1.0 * w.s(1)).add('armL', -0.9 * w.s(1)).add('armR', 0.9 * w.s(1)).add('head', -0.15); }),
  spec('march', 'March', 1.0, true, (w) => { w.add('legL', 0.7 * Math.max(0, w.s(1))).add('legR', 0.7 * Math.max(0, -w.s(1))).add('armL', 0.4 * w.s(1)).add('armR', -0.4 * w.s(1)).add('spine', -0.05); }),
  spec('tiptoe', 'Tiptoe', 1.1, true, (w) => { w.add('legL', 0.2 * w.s(1)).add('legR', -0.2 * w.s(1)).add('shinL', 0.15 * w.s(1)).add('shinR', -0.15 * w.s(1)).add('spine', 0.12).add('armL', 0.18 * w.c(1)).add('armR', -0.18 * w.c(1)); }),
  spec('sneak', 'Sneak', 1.5, true, (w) => { w.add('spine', 0.35).add('chest', 0.12).add('head', -0.25).add('legL', 0.3 * w.s(1)).add('legR', -0.3 * w.s(1)).add('armL', 0.25).add('armR', 0.25); }),
  spec('backpedal', 'Backpedal', 1.0, true, (w) => { w.add('legL', -0.45 * w.s(1)).add('legR', 0.45 * w.s(1)).add('armL', 0.35 * w.s(1)).add('armR', -0.35 * w.s(1)).add('spine', -0.12); }),
  spec('strafe_lean', 'Strafe Lean', 0.9, true, (w) => { w.add('root', 0.14).add('spine', 0.1 * w.s(1)).add('armL', 0.3 * w.c(1)).add('armR', 0.3 * w.c(1)).add('legL', 0.22 * w.s(1)).add('legR', 0.22 * w.s(1)); }),

  // ─── پرش و پرواز (۸) ───
  spec('jump_squat', 'Jump Squat', 0.8, false, (w) => { const c = w.s(1) * 0.5 + 0.5; w.add('legL', 0.6 * c).add('legR', 0.6 * c).add('spine', 0.25 * c).add('armL', -0.4 * c).add('armR', -0.4 * c); }),
  spec('jump_high', 'Jump High', 1.0, false, (w) => { w.add('legL', -0.3 * w.s(1)).add('legR', 0.3 * w.s(1)).add('armL', -1.2 * w.s(1)).add('armR', -1.2 * w.s(1)).add('spine', -0.15 * w.c(1)); }),
  spec('land', 'Land', 0.5, false, (w) => { const c = Math.abs(w.c(1)) * -0.5; w.add('legL', 0.7 * c + 0.2).add('legR', 0.7 * c + 0.2).add('spine', 0.3 * c).add('armL', -0.5 * c).add('armR', -0.5 * c); }),
  spec('fall_flail', 'Fall Flail', 0.7, true, (w) => { w.add('armL', 0.9 * w.s(2)).add('armR', -0.9 * w.s(2)).add('legL', 0.5 * w.c(2)).add('legR', -0.5 * w.c(2)).add('head', 0.15 * w.s(1)); }),
  spec('hover', 'Hover', 1.6, true, (w) => { w.add('spine', 0.05 * w.s(1)).add('armL', 0.25 * w.c(1)).add('armR', -0.25 * w.c(1)).add('legL', 0.12 * w.s(1)).add('legR', 0.12 * w.s(1)); }),
  spec('fly_fast', 'Fly Fast', 0.5, true, (w) => { w.add('wingL', 0.9 * w.s(2)).add('wingR', -0.9 * w.s(2)).add('spine', 0.22).add('legL', 0.1 * w.s(1)).add('legR', -0.1 * w.s(1)); }),
  spec('glide', 'Glide', 1.8, true, (w) => { w.add('wingL', 0.35 * w.s(1)).add('wingR', -0.35 * w.s(1)).add('armL', 0.15 * w.s(1)).add('armR', -0.15 * w.s(1)); }),
  spec('dive', 'Dive', 0.7, false, (w) => { w.add('spine', 0.6 * w.s(1)).add('head', -0.3 * w.s(1)).add('armL', 1.2 * w.s(1)).add('armR', 1.2 * w.s(1)).add('legL', -0.3 * w.s(1)).add('legR', -0.3 * w.s(1)); }),

  // ─── مبارزه (۱۰) ───
  spec('punch', 'Punch', 0.45, false, (w) => { w.add('armR', 1.5 * w.s(1)).add('armL', -0.5 * w.s(1)).add('spine', 0.15 * w.s(1)).add('legL', 0.15 * w.s(1)).add('legR', -0.15 * w.s(1)); }),
  spec('kick', 'Kick', 0.55, false, (w) => { w.add('legR', 1.4 * w.s(1)).add('shinR', 0.6 * w.s(1)).add('spine', -0.2 * w.s(1)).add('armL', 0.5 * w.s(1)); }),
  spec('uppercut', 'Uppercut', 0.6, false, (w) => { w.add('armR', -1.5 * w.s(1)).add('foreR', 0.5 * w.s(1)).add('spine', -0.25 * w.s(1)).add('legL', 0.2 * w.s(1)).add('legR', 0.2 * w.s(1)); }),
  spec('block', 'Block', 0.8, true, (w) => { w.add('armL', 1.1 * Math.abs(w.s(1)) + 0.5).add('armR', -1.1 * Math.abs(w.s(1)) - 0.5).add('foreL', 0.6).add('foreR', 0.6).add('spine', 0.12); }),
  spec('dodge', 'Dodge', 0.5, false, (w) => { w.add('root', 0.35 * w.c(1)).add('spine', -0.2 * w.c(1)).add('legL', 0.3 * w.s(1)).add('legR', 0.3 * w.s(1)).add('armL', 0.4 * w.s(1)); }),
  spec('hurt', 'Hurt', 0.4, false, (w) => { const p = w.s(1); w.add('spine', -0.35 * p).add('head', 0.3 * p).add('armL', 0.6 * p).add('armR', 0.6 * p).add('legL', -0.2 * p); }),
  spec('die', 'Die', 1.0, false, (w) => { const p = w.phase; w.add('root', 1.4 * p).add('spine', 0.5 * p).add('armL', 0.8 * p).add('armR', -0.8 * p).add('head', -0.3 * p); }),
  spec('victory', 'Victory', 1.2, true, (w) => { w.add('armL', -2.2 * (0.5 + 0.5 * w.s(1))).add('armR', -2.2 * (0.5 + 0.5 * w.s(1))).add('spine', -0.1 * w.s(1)).add('legL', 0.1 * w.s(1)).add('legR', -0.1 * w.s(1)); }),
  spec('defeat', 'Defeat', 1.6, true, (w) => { w.add('spine', 0.4 + 0.05 * w.s(1)).add('head', 0.35).add('armL', 0.3).add('armR', 0.3).add('legL', 0.15); }),
  spec('taunt', 'Taunt', 0.9, true, (w) => { w.add('armR', -1.4 * w.c(1)).add('foreR', 0.8 * w.s(2)).add('head', 0.1 * w.s(1)).add('spine', 0.08 * w.s(1)); }),

  // ─── رقص و احساسات (۱۰) ───
  spec('dance', 'Dance', 1.0, true, (w) => { w.add('root', 0.2 * w.s(1)).add('spine', 0.15 * w.c(1)).add('armL', 0.8 * w.s(1)).add('armR', -0.8 * w.s(1)).add('legL', 0.25 * w.c(1)).add('legR', -0.25 * w.c(1)); }),
  spec('dance_fast', 'Dance Fast', 0.5, true, (w) => { w.add('root', 0.25 * w.s(2)).add('armL', 1.0 * w.c(2)).add('armR', -1.0 * w.c(2)).add('head', 0.2 * w.s(2)).add('legL', 0.2 * w.s(2)); }),
  spec('headbang', 'Headbang', 0.6, true, (w) => { w.add('head', 0.55 * w.s(1)).add('spine', 0.2 * w.s(1)).add('armL', 0.4 * w.s(2)).add('armR', -0.4 * w.s(2)); }),
  spec('cheer', 'Cheer', 0.8, true, (w) => { const p = Math.abs(w.s(1)); w.add('armL', -1.8 * p).add('armR', -1.8 * p).add('spine', -0.15 * p).add('legL', -0.1 * p); }),
  spec('clap', 'Clap', 0.5, true, (w) => { const p = w.s(2); w.add('armL', 1.0 + 0.2 * p).add('armR', -1.0 - 0.2 * p).add('foreL', 0.8 * p).add('foreR', -0.8 * p).add('head', 0.08 * w.s(1)); }),
  spec('wave_both', 'Wave Both', 1.3, true, (w) => { w.add('armL', -2.0 + 0.4 * w.s(2)).add('armR', -2.0 - 0.4 * w.s(2)).add('foreL', 0.5 * w.s(2)).add('foreR', -0.5 * w.s(2)); }),
  spec('salute', 'Salute', 1.0, false, (w) => { const p = Math.abs(w.s(1)); w.add('armR', -1.5 * p).add('foreR', 0.9 * p).add('spine', -0.1 * p).add('head', -0.08 * p); }),
  spec('bow', 'Bow', 1.0, false, (w) => { const p = w.s(1) * 0.5 + 0.5; w.add('spine', 0.7 * p).add('head', 0.3 * p).add('armL', 0.3 * p).add('armR', 0.3 * p); }),
  spec('shrug', 'Shrug', 0.9, false, (w) => { const p = w.s(1); w.add('armL', 0.4 * p).add('armR', 0.4 * p).add('foreL', 0.7 * p).add('foreR', -0.7 * p).add('head', 0.15 * p).add('spine', 0.08 * p); }),
  spec('stretch', 'Stretch', 1.6, true, (w) => { const p = 0.5 + 0.5 * w.s(1); w.add('armL', -2.0 * p).add('armR', -2.0 * p).add('spine', -0.2 * p).add('head', -0.15 * p); }),

  // ─── مهارت‌ها و حالت‌های خاص (۱۰) ───
  spec('swim', 'Swim', 1.0, true, (w) => { w.add('spine', 0.5).add('armL', 1.1 * w.s(1)).add('armR', -1.1 * w.s(1)).add('legL', 0.6 * w.c(1)).add('legR', -0.6 * w.c(1)).add('head', -0.3); }),
  spec('climb', 'Climb', 1.2, true, (w) => { w.add('armL', -1.3 + 0.4 * w.s(1)).add('armR', -1.3 - 0.4 * w.s(1)).add('legL', 0.5 * w.c(1)).add('legR', -0.5 * w.c(1)).add('spine', 0.1); }),
  spec('crouch', 'Crouch', 1.0, true, (w) => { w.add('legL', 0.6 + 0.05 * w.s(1)).add('legR', 0.6 + 0.05 * w.s(1)).add('spine', 0.35).add('head', -0.2).add('armL', 0.25).add('armR', 0.25); }),
  spec('throw', 'Throw', 0.6, false, (w) => { const p = w.s(1); w.add('armR', -1.3 * p).add('foreR', -0.6 * p).add('spine', 0.3 * p).add('legL', 0.2 * p).add('legR', -0.2 * p); }),
  spec('cast_spell', 'Cast Spell', 1.2, true, (w) => { w.add('armL', -1.4 + 0.2 * w.s(1)).add('armR', -1.4 - 0.2 * w.s(1)).add('foreL', 0.5 * w.c(1)).add('foreR', -0.5 * w.c(1)).add('head', 0.15 * w.s(1)).add('spine', -0.12); }),
  spec('shoot', 'Shoot', 0.5, false, (w) => { const p = Math.abs(w.s(1)); w.add('armL', -1.5 * p).add('armR', -1.5 * p).add('spine', -0.15 * p).add('legL', 0.15 * p); }),
  spec('reload', 'Reload', 1.0, true, (w) => { w.add('armL', 0.7).add('armR', 0.7).add('foreL', 0.5 * w.s(2)).add('foreR', -0.5 * w.s(2)).add('head', 0.25).add('spine', 0.12); }),
  spec('dig', 'Dig', 0.8, true, (w) => { w.add('spine', 0.4 + 0.15 * w.s(1)).add('armL', 0.8 * w.s(1)).add('armR', 0.8 * w.s(1)).add('foreL', 0.4 * w.c(1)).add('foreR', 0.4 * w.c(1)); }),
  spec('sleep', 'Sleep', 2.0, true, (w) => { w.add('spine', 0.55 + 0.04 * w.s(1)).add('head', 0.35 + 0.03 * w.s(1)).add('armL', 0.3).add('armR', 0.3).add('legL', 0.25).add('legR', 0.25); }),
  spec('meditate', 'Meditate', 2.2, true, (w) => { w.add('spine', 0.08 * w.s(1)).add('head', -0.1 + 0.05 * w.s(1)).add('armL', -0.7 + 0.08 * w.c(1)).add('armR', -0.7 - 0.08 * w.c(1)).add('foreL', 0.6).add('foreR', 0.6); }),
  spec('jump_back', 'Jump Back', 0.9, false, (w) => { const p = w.s(1); w.add('root', -0.4 * p).add('spine', -0.25 * p).add('legL', 0.5 * p).add('legR', 0.5 * p).add('armL', -0.9 * p).add('armR', -0.9 * p); }),
  spec('look_around', 'Look Around', 2.4, true, (w) => { w.add('head', 0.5 * w.s(1)).add('spine', 0.08 * w.s(2)).add('armL', 0.12 * w.c(1)).add('armR', -0.12 * w.c(1)); }),
];

/** کلیپ‌های اضافه (۵۰ کلیپ) را بدون تکرار شناسه‌های موجود کاراکتر می‌سازد. */
export function buildExtraClips(character: Character, includeExisting = false): Record<string, AnimationClip> {
  const out: Record<string, AnimationClip> = {};
  for (const specItem of EXTRA_CLIP_SPECS) {
    if (!includeExisting && character.clips && character.clips[specItem.id]) continue;
    out[specItem.id] = buildClipFromSpec(character, specItem);
  }
  return out;
}
