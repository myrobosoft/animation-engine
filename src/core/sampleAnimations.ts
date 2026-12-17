import type {
  Character, AnimationClip, Keyframe, Pose, Easing, SampledPose
} from './types';

/** ایجاد keyframe از یک map ساده */
function makeKeyframe(
  time: number,
  angles: Record<string, number>,
  character: Character,
  easing: Easing = { type: 'easeInOut' }
): Keyframe {
  const poses: Record<string, Pose> = {};
  for (const [id, bone] of Object.entries(character.bones)) {
    poses[id] = {
      boneId: id,
      angle: angles[id] ?? bone.angle,
      position: { ...bone.position },
    };
  }
  return { time, poses, easing };
}

/** گرفتن زاویه‌ی یک bone از کی‌فریم اول به‌عنوان پایه */
function baseAngles(character: Character): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [id, b] of Object.entries(character.bones)) out[id] = b.angle;
  return out;
}

// ─────────────────────────────────────────
// idle: نفس کشیدن
// ─────────────────────────────────────────
export function makeIdleClip(character: Character): AnimationClip {
  const base = baseAngles(character);
  const kf0 = makeKeyframe(0, base, character);
  const breathe = { ...base };
  // تغییر جزئی در spine و سر
  if (breathe['spine'] !== undefined) breathe['spine'] += 0.02;
  if (breathe['head'] !== undefined) breathe['head'] -= 0.02;
  const kf1 = makeKeyframe(1.0, breathe, character);
  const kf2 = makeKeyframe(2.0, base, character);

  return {
    id: 'idle',
    name: 'idle',
    duration: 2.0,
    loop: true,
    keyframes: [kf0, kf1, kf2],
  };
}

// ─────────────────────────────────────────
// walk: راه رفتن (۲ پا)
// ─────────────────────────────────────────
export function makeWalkClip(character: Character): AnimationClip {
  const base = baseAngles(character);
  const hasLegs = base['legL'] !== undefined || base['upperLegL'] !== undefined;
  const legUpperL = hasLegs
    ? (base['upperLegL'] !== undefined ? 'upperLegL' : 'legL')
    : null;
  const legUpperR = hasLegs
    ? (base['upperLegR'] !== undefined ? 'upperLegR' : 'legR')
    : null;
  const legLowerL = base['lowerLegL'] !== undefined ? 'lowerLegL' : null;
  const legLowerR = base['lowerLegR'] !== undefined ? 'lowerLegR' : null;
  const armL = base['upperArmL'] !== undefined ? 'upperArmL' : (base['armL'] !== undefined ? 'armL' : null);
  const armR = base['upperArmR'] !== undefined ? 'upperArmR' : (base['armR'] !== undefined ? 'armR' : null);

  // فاز ۱: پای چپ جلو، پای راست عقب، دست چپ عقب، دست راست جلو
  const phase1 = { ...base };
  if (legUpperL) phase1[legUpperL] = Math.PI / 2 + 0.6;
  if (legUpperR) phase1[legUpperR] = Math.PI / 2 - 0.6;
  if (legLowerL) phase1[legLowerL] = -0.3;
  if (legLowerR) phase1[legLowerR] = 0.3;
  if (armL) phase1[armL] = Math.PI / 2 + 0.5;
  if (armR) phase1[armR] = Math.PI / 2 - 0.5;
  if (phase1['spine'] !== undefined) phase1['spine'] += 0.05;
  if (phase1['head'] !== undefined) phase1['head'] -= 0.05;

  // فاز ۲: بین راه — هر دو پا زیر، کمی بالا
  const phase2 = { ...base };
  if (legUpperL) phase2[legUpperL] = Math.PI / 2 + 0.15;
  if (legUpperR) phase2[legUpperR] = Math.PI / 2 - 0.15;
  if (legLowerL) phase2[legLowerL] = 0;
  if (legLowerR) phase2[legLowerR] = 0;
  if (armL) phase2[armL] = Math.PI / 2 + 0.15;
  if (armR) phase2[armR] = Math.PI / 2 - 0.15;

  // فاز ۳: برعکس فاز ۱
  const phase3 = { ...base };
  if (legUpperL) phase3[legUpperL] = Math.PI / 2 - 0.6;
  if (legUpperR) phase3[legUpperR] = Math.PI / 2 + 0.6;
  if (legLowerL) phase3[legLowerL] = 0.3;
  if (legLowerR) phase3[legLowerR] = -0.3;
  if (armL) phase3[armL] = Math.PI / 2 - 0.5;
  if (armR) phase3[armR] = Math.PI / 2 + 0.5;
  if (phase3['spine'] !== undefined) phase3['spine'] += 0.05;
  if (phase3['head'] !== undefined) phase3['head'] -= 0.05;

  // فاز ۴: بین راه — برگشت به پایه
  const phase4 = { ...base };
  if (legUpperL) phase4[legUpperL] = Math.PI / 2 - 0.15;
  if (legUpperR) phase4[legUpperR] = Math.PI / 2 + 0.15;
  if (armL) phase4[armL] = Math.PI / 2 - 0.15;
  if (armR) phase4[armR] = Math.PI / 2 + 0.15;

  const kfs = [
    makeKeyframe(0.0, phase1, character, { type: 'easeInOut' }),
    makeKeyframe(0.25, phase2, character, { type: 'easeInOut' }),
    makeKeyframe(0.5, phase3, character, { type: 'easeInOut' }),
    makeKeyframe(0.75, phase4, character, { type: 'easeInOut' }),
    makeKeyframe(1.0, phase1, character, { type: 'easeInOut' }),
  ];

  return { id: 'walk', name: 'walk', duration: 1.0, loop: true, keyframes: kfs };
}

// ─────────────────────────────────────────
// run: دویدن (سریع‌تر، خم‌تر)
// ─────────────────────────────────────────
export function makeRunClip(character: Character): AnimationClip {
  const base = baseAngles(character);
  const legL = base['upperLegL'] !== undefined ? 'upperLegL' : 'legL';
  const legR = base['upperLegR'] !== undefined ? 'upperLegR' : 'legR';
  const armL = base['upperArmL'] !== undefined ? 'upperArmL' : 'armL';
  const armR = base['upperArmR'] !== undefined ? 'upperArmR' : 'armR';

  const lean = { ...base };
  if (lean['spine'] !== undefined) lean['spine'] += 0.25;
  if (lean['chest'] !== undefined) lean['chest'] += 0.15;

  const phaseA = { ...lean };
  if (phaseA[legL]) phaseA[legL] = Math.PI / 2 + 1.0;
  if (phaseA[legR]) phaseA[legR] = Math.PI / 2 - 0.8;
  if (phaseA[armL]) phaseA[armL] = Math.PI / 2 + 0.9;
  if (phaseA[armR]) phaseA[armR] = Math.PI / 2 - 0.9;

  const phaseB = { ...lean };
  if (phaseB[legL]) phaseB[legL] = Math.PI / 2 - 0.8;
  if (phaseB[legR]) phaseB[legR] = Math.PI / 2 + 1.0;
  if (phaseB[armL]) phaseB[armL] = Math.PI / 2 - 0.9;
  if (phaseB[armR]) phaseB[armR] = Math.PI / 2 + 0.9;

  const kfs = [
    makeKeyframe(0.0, phaseA, character, { type: 'easeInOut' }),
    makeKeyframe(0.3, phaseB, character, { type: 'easeInOut' }),
    makeKeyframe(0.6, phaseA, character, { type: 'easeInOut' }),
  ];

  return { id: 'run', name: 'run', duration: 0.6, loop: true, keyframes: kfs };
}

// ─────────────────────────────────────────
// jump: پرش (بدون loop)
// ─────────────────────────────────────────
export function makeJumpClip(character: Character): AnimationClip {
  const base = baseAngles(character);
  const legL = base['legL'] !== undefined ? 'legL' : 'upperLegL';
  const legR = base['legR'] !== undefined ? 'legR' : 'upperLegR';

  // خم شدن
  const crouch = { ...base };
  if (crouch[legL]) crouch[legL] = Math.PI / 2 + 0.6;
  if (crouch[legR]) crouch[legR] = Math.PI / 2 - 0.6;
  if (crouch['spine']) crouch['spine'] += 0.2;

  // پرش
  const airborne = { ...base };
  if (airborne[legL]) airborne[legL] = Math.PI / 2 - 0.3;
  if (airborne[legR]) airborne[legR] = Math.PI / 2 + 0.3;
  if (airborne['spine']) airborne['spine'] -= 0.1;

  const kfs = [
    makeKeyframe(0.0, base, character),
    makeKeyframe(0.2, crouch, character, { type: 'easeOut' }),
    makeKeyframe(0.4, airborne, character, { type: 'easeOut' }),
    makeKeyframe(0.7, airborne, character, { type: 'easeIn' }),
    makeKeyframe(0.9, crouch, character, { type: 'easeIn' }),
    makeKeyframe(1.1, base, character, { type: 'easeOut' }),
  ];

  return { id: 'jump', name: 'jump', duration: 1.1, loop: false, keyframes: kfs };
}

// ─────────────────────────────────────────
// wave: دست تکون
// ─────────────────────────────────────────
export function makeWaveClip(character: Character): AnimationClip {
  const base = baseAngles(character);
  const armR = base['upperArmR'] !== undefined ? 'upperArmR' : 'armR';
  const lowerR = base['lowerArmR'] !== undefined ? 'lowerArmR' : null;

  const raised = { ...base };
  if (raised[armR]) raised[armR] = -Math.PI / 2 + 0.3;
  if (lowerR && raised[lowerR]) raised[lowerR] = 0.5;

  const raised2 = { ...raised };
  if (lowerR && raised2[lowerR]) raised2[lowerR] = -0.5;

  const kfs = [
    makeKeyframe(0.0, base, character),
    makeKeyframe(0.3, raised, character, { type: 'easeOut' }),
    makeKeyframe(0.6, raised2, character, { type: 'easeInOut' }),
    makeKeyframe(0.9, raised, character, { type: 'easeInOut' }),
    makeKeyframe(1.2, raised2, character, { type: 'easeInOut' }),
    makeKeyframe(1.5, base, character, { type: 'easeIn' }),
  ];

  return { id: 'wave', name: 'wave', duration: 1.5, loop: false, keyframes: kfs };
}

// ─────────────────────────────────────────
// attack: ضربه
// ─────────────────────────────────────────
export function makeAttackClip(character: Character): AnimationClip {
  const base = baseAngles(character);
  const armR = base['upperArmR'] !== undefined ? 'upperArmR' : 'armR';

  const windup = { ...base };
  if (windup[armR]) windup[armR] = -Math.PI / 2 - 0.5;

  const strike = { ...base };
  if (strike[armR]) strike[armR] = Math.PI / 2 + 0.5;
  if (strike['spine']) strike['spine'] += 0.3;

  const kfs = [
    makeKeyframe(0.0, base, character),
    makeKeyframe(0.15, windup, character, { type: 'easeOut' }),
    makeKeyframe(0.3, strike, character, { type: 'easeIn' }),
    makeKeyframe(0.6, base, character, { type: 'easeOut' }),
  ];

  return { id: 'attack', name: 'attack', duration: 0.6, loop: false, keyframes: kfs };
}

// ─────────────────────────────────────────
// fall: افتادن
// ─────────────────────────────────────────
export function makeFallClip(character: Character): AnimationClip {
  const base = baseAngles(character);

  const tilt = { ...base };
  if (tilt['spine']) tilt['spine'] = 0.3;
  if (tilt['head']) tilt['head'] = -0.2;

  const ground = { ...base };
  if (ground['spine']) ground['spine'] = Math.PI / 2;
  if (ground['head']) ground['head'] = 0;

  const kfs = [
    makeKeyframe(0.0, base, character),
    makeKeyframe(0.4, tilt, character, { type: 'easeIn' }),
    makeKeyframe(1.0, ground, character, { type: 'easeOut' }),
  ];

  return { id: 'fall', name: 'fall', duration: 1.0, loop: false, keyframes: kfs };
}

// ─────────────────────────────────────────
// fly: پرواز (برای پرنده)
// ─────────────────────────────────────────
export function makeFlyClip(character: Character): AnimationClip {
  const base = baseAngles(character);
  const wingTL = base['wingTopL'] !== undefined ? 'wingTopL' : null;
  const wingBL = base['wingBotL'] !== undefined ? 'wingBotL' : null;
  const wingTR = base['wingTopR'] !== undefined ? 'wingTopR' : null;
  const wingBR = base['wingBotR'] !== undefined ? 'wingBotR' : null;

  const up = { ...base };
  if (wingTL) up[wingTL] = -Math.PI / 2 - 0.6;
  if (wingTR) up[wingTR] = Math.PI / 2 + 0.6;
  if (wingBL) up[wingBL] = 0.2;
  if (wingBR) up[wingBR] = -0.2;

  const down = { ...base };
  if (wingTL) down[wingTL] = -Math.PI / 2 + 0.4;
  if (wingTR) down[wingTR] = Math.PI / 2 - 0.4;
  if (wingBL) down[wingBL] = -0.2;
  if (wingBR) down[wingBR] = 0.2;

  const kfs = [
    makeKeyframe(0.0, up, character, { type: 'easeInOut' }),
    makeKeyframe(0.25, base, character, { type: 'easeInOut' }),
    makeKeyframe(0.5, down, character, { type: 'easeInOut' }),
    makeKeyframe(0.75, base, character, { type: 'easeInOut' }),
    makeKeyframe(1.0, up, character, { type: 'easeInOut' }),
  ];

  return { id: 'fly', name: 'fly', duration: 1.0, loop: true, keyframes: kfs };
}

// ─────────────────────────────────────────
// API: همه‌ی clipها برای یک کاراکتر
// ─────────────────────────────────────────
export interface ClipLibrary {
  [clipId: string]: AnimationClip;
}

export function getAllSampleClips(character: Character): ClipLibrary {
  const clips: ClipLibrary = {};
  clips.idle = makeIdleClip(character);
  clips.walk = makeWalkClip(character);
  clips.run = makeRunClip(character);
  clips.jump = makeJumpClip(character);
  clips.wave = makeWaveClip(character);
  clips.attack = makeAttackClip(character);
  clips.fall = makeFallClip(character);
  // fly فقط برای پرنده
  if (character.bones['wingTopL']) {
    clips.fly = makeFlyClip(character);
  }
  return clips;
}

// ─────────────────────────────────────────
// API: کاراکتر با انیمیشن پیش‌فرض
// ─────────────────────────────────────────
export function applyDefaultAnimation(character: Character): Character {
  const clips = getAllSampleClips(character);
  character.clip = clips.idle;
  return character;
}

/** یک کاراکتر رو با کل کتابخانه‌ی clip آماده کن */
export function decorateCharacterWithClips(
  character: Character,
  clipIds: string[]
): Character {
  const all = getAllSampleClips(character);
  // انتخاب اولین clip به‌عنوان active
  const first = clipIds.find((id) => all[id]);
  if (first) character.clip = all[first];
  return character;
}

/** ذخیره‌ی همه‌ی clipها در یک آبجکت جدا (برای نگه‌داری) */
export function buildClipLibrary(character: Character): Record<string, AnimationClip> {
  return getAllSampleClips(character);
}
