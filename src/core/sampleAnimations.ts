import type { Character, AnimationClip, Keyframe, Pose, Easing } from './types';

function makeKeyframe(time: number, angles: Record<string, number>, character: Character, easing: Easing = { type: 'easeInOut' }): Keyframe {
  const poses: Record<string, Pose> = {};
  for (const [id, bone] of Object.entries(character.bones)) {
    poses[id] = { boneId: id, angle: angles[id] ?? bone.angle, position: { ...bone.position } };
  }
  return { time, poses, easing };
}

function baseAngles(character: Character): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [id, b] of Object.entries(character.bones)) out[id] = b.angle;
  return out;
}

export function makeIdleClip(character: Character): AnimationClip {
  const base = baseAngles(character);
  const kf0 = makeKeyframe(0, base, character);
  const breathe = { ...base };
  if (breathe['spine'] !== undefined) breathe['spine'] += 0.02;
  if (breathe['head'] !== undefined) breathe['head'] -= 0.02;
  const kf1 = makeKeyframe(1.0, breathe, character);
  const kf2 = makeKeyframe(2.0, base, character);
  return { id: 'idle', name: 'idle', duration: 2.0, loop: true, keyframes: [kf0, kf1, kf2] };
}

export function makeWalkClip(character: Character): AnimationClip {
  const base = baseAngles(character);
  const legUpperL = base['upperLegL'] !== undefined ? 'upperLegL' : (base['legL'] ? 'legL' : null);
  const legUpperR = base['upperLegR'] !== undefined ? 'upperLegR' : (base['legR'] ? 'legR' : null);
  const legLowerL = base['lowerLegL'] !== undefined ? 'lowerLegL' : null;
  const legLowerR = base['lowerLegR'] !== undefined ? 'lowerLegR' : null;
  const armL = base['upperArmL'] !== undefined ? 'upperArmL' : (base['armL'] ? 'armL' : null);
  const armR = base['upperArmR'] !== undefined ? 'upperArmR' : (base['armR'] ? 'armR' : null);

  const phase1 = { ...base };
  if (legUpperL) phase1[legUpperL] = Math.PI / 2 + 0.6;
  if (legUpperR) phase1[legUpperR] = Math.PI / 2 - 0.6;
  if (legLowerL) phase1[legLowerL] = -0.3;
  if (legLowerR) phase1[legLowerR] = 0.3;
  if (armL) phase1[armL] = Math.PI / 2 + 0.5;
  if (armR) phase1[armR] = Math.PI / 2 - 0.5;
  if (phase1['spine']) phase1['spine'] += 0.05;
  if (phase1['head']) phase1['head'] -= 0.05;

  const phase2 = { ...base };
  if (legUpperL) phase2[legUpperL] = Math.PI / 2 + 0.15;
  if (legUpperR) phase2[legUpperR] = Math.PI / 2 - 0.15;
  if (legLowerL) phase2[legLowerL] = 0;
  if (legLowerR) phase2[legLowerR] = 0;
  if (armL) phase2[armL] = Math.PI / 2 + 0.15;
  if (armR) phase2[armR] = Math.PI / 2 - 0.15;

  const phase3 = { ...base };
  if (legUpperL) phase3[legUpperL] = Math.PI / 2 - 0.6;
  if (legUpperR) phase3[legUpperR] = Math.PI / 2 + 0.6;
  if (legLowerL) phase3[legLowerL] = 0.3;
  if (legLowerR) phase3[legLowerR] = -0.3;
  if (armL) phase3[armL] = Math.PI / 2 - 0.5;
  if (armR) phase3[armR] = Math.PI / 2 + 0.5;
  if (phase3['spine']) phase3['spine'] += 0.05;
  if (phase3['head']) phase3['head'] -= 0.05;

  const phase4 = { ...base };
  if (legUpperL) phase4[legUpperL] = Math.PI / 2 - 0.15;
  if (legUpperR) phase4[legUpperR] = Math.PI / 2 + 0.15;
  if (armL) phase4[armL] = Math.PI / 2 - 0.15;
  if (armR) phase4[armR] = Math.PI / 2 + 0.15;

  return {
    id: 'walk', name: 'walk', duration: 1.0, loop: true,
    keyframes: [
      makeKeyframe(0.0, phase1, character), makeKeyframe(0.25, phase2, character),
      makeKeyframe(0.5, phase3, character), makeKeyframe(0.75, phase4, character),
      makeKeyframe(1.0, phase1, character)
    ]
  };
}

export function makeRunClip(character: Character): AnimationClip {
  const base = baseAngles(character);
  const legL = base['upperLegL'] !== undefined ? 'upperLegL' : 'legL';
  const legR = base['upperLegR'] !== undefined ? 'upperLegR' : 'legR';
  const armL = base['upperArmL'] !== undefined ? 'upperArmL' : 'armL';
  const armR = base['upperArmR'] !== undefined ? 'upperArmR' : 'armR';

  const lean = { ...base };
  if (lean['spine']) lean['spine'] += 0.25;
  if (lean['chest']) lean['chest'] += 0.15;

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

  return {
    id: 'run', name: 'run', duration: 0.6, loop: true,
    keyframes: [makeKeyframe(0.0, phaseA, character), makeKeyframe(0.3, phaseB, character), makeKeyframe(0.6, phaseA, character)]
  };
}

export function makeJumpClip(character: Character): AnimationClip {
  const base = baseAngles(character);
  const legL = base['legL'] ? 'legL' : 'upperLegL';
  const legR = base['legR'] ? 'legR' : 'upperLegR';

  const crouch = { ...base };
  if (crouch[legL]) crouch[legL] = Math.PI / 2 + 0.6;
  if (crouch[legR]) crouch[legR] = Math.PI / 2 - 0.6;
  if (crouch['spine']) crouch['spine'] += 0.2;

  const airborne = { ...base };
  if (airborne[legL]) airborne[legL] = Math.PI / 2 - 0.3;
  if (airborne[legR]) airborne[legR] = Math.PI / 2 + 0.3;
  if (airborne['spine']) airborne['spine'] -= 0.1;

  return {
    id: 'jump', name: 'jump', duration: 1.1, loop: false,
    keyframes: [
      makeKeyframe(0.0, base, character), makeKeyframe(0.2, crouch, character, { type: 'easeOut' }),
      makeKeyframe(0.4, airborne, character, { type: 'easeOut' }), makeKeyframe(0.7, airborne, character, { type: 'easeIn' }),
      makeKeyframe(0.9, crouch, character, { type: 'easeIn' }), makeKeyframe(1.1, base, character, { type: 'easeOut' })
    ]
  };
}

export function makeWaveClip(character: Character): AnimationClip {
  const base = baseAngles(character);
  const armR = base['upperArmR'] !== undefined ? 'upperArmR' : 'armR';
  const lowerR = base['lowerArmR'] !== undefined ? 'lowerArmR' : null;

  const raised = { ...base };
  if (raised[armR]) raised[armR] = -Math.PI / 2 + 0.3;
  if (lowerR && raised[lowerR]) raised[lowerR] = 0.5;

  const raised2 = { ...raised };
  if (lowerR && raised2[lowerR]) raised2[lowerR] = -0.5;

  return {
    id: 'wave', name: 'wave', duration: 1.5, loop: false,
    keyframes: [
      makeKeyframe(0.0, base, character), makeKeyframe(0.3, raised, character, { type: 'easeOut' }),
      makeKeyframe(0.6, raised2, character), makeKeyframe(0.9, raised, character),
      makeKeyframe(1.2, raised2, character), makeKeyframe(1.5, base, character, { type: 'easeIn' })
    ]
  };
}

export function makeAttackClip(character: Character): AnimationClip {
  const base = baseAngles(character);
  const armR = base['upperArmR'] !== undefined ? 'upperArmR' : 'armR';

  const windup = { ...base };
  if (windup[armR]) windup[armR] = -Math.PI / 2 - 0.5;

  const strike = { ...base };
  if (strike[armR]) strike[armR] = Math.PI / 2 + 0.5;
  if (strike['spine']) strike['spine'] += 0.3;

  return {
    id: 'attack', name: 'attack', duration: 0.6, loop: false,
    keyframes: [
      makeKeyframe(0.0, base, character), makeKeyframe(0.15, windup, character, { type: 'easeOut' }),
      makeKeyframe(0.3, strike, character, { type: 'easeIn' }), makeKeyframe(0.6, base, character, { type: 'easeOut' })
    ]
  };
}

export function makeFallClip(character: Character): AnimationClip {
  const base = baseAngles(character);
  const tilt = { ...base };
  if (tilt['spine']) tilt['spine'] = 0.3;
  if (tilt['head']) tilt['head'] = -0.2;

  const ground = { ...base };
  if (ground['spine']) ground['spine'] = Math.PI / 2;
  if (ground['head']) ground['head'] = 0;

  return {
    id: 'fall', name: 'fall', duration: 1.0, loop: false,
    keyframes: [makeKeyframe(0.0, base, character), makeKeyframe(0.4, tilt, character, { type: 'easeIn' }), makeKeyframe(1.0, ground, character, { type: 'easeOut' })]
  };
}

export function makeFlyClip(character: Character): AnimationClip {
  const base = baseAngles(character);
  const wingTL = base['wingTopL'] ? 'wingTopL' : null;
  const wingTR = base['wingTopR'] ? 'wingTopR' : null;
  const wingBL = base['wingBotL'] ? 'wingBotL' : null;
  const wingBR = base['wingBotR'] ? 'wingBotR' : null;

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

  return {
    id: 'fly', name: 'fly', duration: 1.0, loop: true,
    keyframes: [
      makeKeyframe(0.0, up, character), makeKeyframe(0.25, base, character),
      makeKeyframe(0.5, down, character), makeKeyframe(0.75, base, character), makeKeyframe(1.0, up, character)
    ]
  };
}

export interface ClipLibrary { [clipId: string]: AnimationClip; }

export function getAllSampleClips(character: Character): ClipLibrary {
  const clips: ClipLibrary = {};
  clips.idle = makeIdleClip(character);
  clips.walk = makeWalkClip(character);
  clips.run = makeRunClip(character);
  clips.jump = makeJumpClip(character);
  clips.wave = makeWaveClip(character);
  clips.attack = makeAttackClip(character);
  clips.fall = makeFallClip(character);
  if (character.bones['wingTopL']) clips.fly = makeFlyClip(character);
  return clips;
}

export function applyDefaultAnimation(character: Character): Character { return character; }
export function decorateCharacterWithClips(character: Character, clipIds: string[]): Character { return character; }
export function buildClipLibrary(character: Character): Record<string, AnimationClip> { return getAllSampleClips(character); }
