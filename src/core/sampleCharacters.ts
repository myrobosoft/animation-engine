import type { Character, Bone, IKChain } from './types';

interface BoneDef { id: string; name: string; parentId: string | null; length: number; angle: number; position: { x: number; y: number }; }
function makeBones(defs: BoneDef[]): Record<string, Bone> {
  const out: Record<string, Bone> = {};
  for (const d of defs) out[d.id] = { ...d };
  return out;
}

export function makeStickman(): Character {
  const bones = makeBones([
    { id: 'root',  name: 'root',  parentId: null,    length: 0,  angle: 0, position: { x: 0, y: 0 } },
    { id: 'spine', name: 'spine', parentId: 'root',  length: 80, angle: -Math.PI / 2, position: { x: 0, y: 0 } },
    { id: 'neck',  name: 'neck',  parentId: 'spine', length: 40, angle: 0, position: { x: 0, y: 0 } },
    { id: 'head',  name: 'head',  parentId: 'neck',  length: 30, angle: 0, position: { x: 0, y: 0 } },
    { id: 'armL',  name: 'armL',  parentId: 'spine', length: 60, angle: Math.PI / 2 + 0.3, position: { x: 0, y: -60 } },
    { id: 'armR',  name: 'armR',  parentId: 'spine', length: 60, angle: Math.PI / 2 - 0.3, position: { x: 0, y: -60 } },
    { id: 'legL',  name: 'legL',  parentId: 'root',  length: 70, angle: Math.PI / 2 + 0.2, position: { x: -10, y: 80 } },
    { id: 'legR',  name: 'legR',  parentId: 'root',  length: 70, angle: Math.PI / 2 - 0.2, position: { x: 10, y: 80 } },
  ]);
  return { id: 'char_stickman', name: 'Stickman', bones, rootBoneId: 'root', clips: {}, activeClipId: 'idle', ikChains: [] };
}

export function makeFullHuman(): Character {
  const bones = makeBones([
    { id: 'root',      name: 'root',      parentId: null,        length: 0,   angle: 0,              position: { x: 0, y: 0 } },
    { id: 'hip',       name: 'hip',       parentId: 'root',      length: 20,  angle: -Math.PI / 2,   position: { x: 0, y: 0 } },
    { id: 'spine',     name: 'spine',     parentId: 'hip',       length: 70,  angle: 0,              position: { x: 0, y: 0 } },
    { id: 'chest',     name: 'chest',     parentId: 'spine',     length: 30,  angle: 0,              position: { x: 0, y: 0 } },
    { id: 'neck',      name: 'neck',      parentId: 'chest',     length: 20,  angle: 0,              position: { x: 0, y: 0 } },
    { id: 'head',      name: 'head',      parentId: 'neck',      length: 35,  angle: 0,              position: { x: 0, y: 0 } },
    { id: 'shoulderL', name: 'shoulderL', parentId: 'chest',     length: 15,  angle: Math.PI - 0.4,  position: { x: 0, y: -10 } },
    { id: 'upperArmL', name: 'upperArmL', parentId: 'shoulderL', length: 45,  angle: 0.4,            position: { x: 0, y: 0 } },
    { id: 'lowerArmL', name: 'lowerArmL', parentId: 'upperArmL', length: 40,  angle: 0.3,            position: { x: 0, y: 0 } },
    { id: 'shoulderR', name: 'shoulderR', parentId: 'chest',     length: 15,  angle: 0.4,            position: { x: 0, y: -10 } },
    { id: 'upperArmR', name: 'upperArmR', parentId: 'shoulderR', length: 45,  angle: -0.4,           position: { x: 0, y: 0 } },
    { id: 'lowerArmR', name: 'lowerArmR', parentId: 'upperArmR', length: 40,  angle: -0.3,           position: { x: 0, y: 0 } },
    { id: 'upperLegL', name: 'upperLegL', parentId: 'hip',       length: 55,  angle: Math.PI / 2 + 0.1, position: { x: -12, y: 0 } },
    { id: 'lowerLegL', name: 'lowerLegL', parentId: 'upperLegL', length: 55,  angle: -0.1,           position: { x: 0, y: 0 } },
    { id: 'footL',     name: 'footL',     parentId: 'lowerLegL', length: 25,  angle: Math.PI / 2,    position: { x: 0, y: 0 } },
    { id: 'upperLegR', name: 'upperLegR', parentId: 'hip',       length: 55,  angle: Math.PI / 2 - 0.1, position: { x: 12, y: 0 } },
    { id: 'lowerLegR', name: 'lowerLegR', parentId: 'upperLegR', length: 55,  angle: 0.1,            position: { x: 0, y: 0 } },
    { id: 'footR',     name: 'footR',     parentId: 'lowerLegR', length: 25,  angle: Math.PI / 2,    position: { x: 0, y: 0 } },
  ]);
  const ikChains: IKChain[] = [
    { id: 'ik_armL', name: 'بازوی چپ', boneIds: ['upperArmL', 'lowerArmL'], endBoneId: 'lowerArmL', enabled: false },
    { id: 'ik_armR', name: 'بازوی راست', boneIds: ['upperArmR', 'lowerArmR'], endBoneId: 'lowerArmR', enabled: false },
    { id: 'ik_legL', name: 'پای چپ', boneIds: ['upperLegL', 'lowerLegL'], endBoneId: 'lowerLegL', enabled: true },
    { id: 'ik_legR', name: 'پای راست', boneIds: ['upperLegR', 'lowerLegR'], endBoneId: 'lowerLegR', enabled: true },
  ];
  return { id: 'char_fullhuman', name: 'Full Human', bones, rootBoneId: 'root', clips: {}, activeClipId: 'idle', ikChains };
}

export function makeRobot(): Character {
  const bones = makeBones([
    { id: 'root',     name: 'root',     parentId: null,       length: 0,   angle: 0,               position: { x: 0, y: 0 } },
    { id: 'body',     name: 'body',     parentId: 'root',     length: 90,  angle: -Math.PI / 2,    position: { x: 0, y: 0 } },
    { id: 'headBase', name: 'headBase', parentId: 'body',     length: 30,  angle: 0,               position: { x: 0, y: 0 } },
    { id: 'head',     name: 'head',     parentId: 'headBase', length: 40,  angle: 0,               position: { x: 0, y: 0 } },
    { id: 'antenna',  name: 'antenna',  parentId: 'head',     length: 25,  angle: 0,               position: { x: 0, y: 0 } },
    { id: 'armMountL', name: 'armMountL', parentId: 'body',   length: 10,  angle: Math.PI - 0.2,   position: { x: 0, y: -30 } },
    { id: 'armL',      name: 'armL',      parentId: 'armMountL', length: 55, angle: 0.2,            position: { x: 0, y: 0 } },
    { id: 'handL',     name: 'handL',     parentId: 'armL',   length: 20,  angle: 0,               position: { x: 0, y: 0 } },
    { id: 'armMountR', name: 'armMountR', parentId: 'body',   length: 10,  angle: 0.2,             position: { x: 0, y: -30 } },
    { id: 'armR',      name: 'armR',      parentId: 'armMountR', length: 55, angle: -0.2,           position: { x: 0, y: 0 } },
    { id: 'handR',     name: 'handR',     parentId: 'armR',   length: 20,  angle: 0,               position: { x: 0, y: 0 } },
    { id: 'legL',      name: 'legL',      parentId: 'root',   length: 75,  angle: Math.PI / 2 + 0.1, position: { x: -15, y: 90 } },
    { id: 'legR',      name: 'legR',      parentId: 'root',   length: 75,  angle: Math.PI / 2 - 0.1, position: { x: 15, y: 90 } },
  ]);
  return { id: 'char_robot', name: 'Robot', bones, rootBoneId: 'root', clips: {}, activeClipId: 'idle', ikChains: [] };
}

export function makeBird(): Character {
  const bones = makeBones([
    { id: 'root',  name: 'root',  parentId: null,    length: 0,   angle: 0,             position: { x: 0, y: 0 } },
    { id: 'body',  name: 'body',  parentId: 'root',  length: 50,  angle: 0,             position: { x: 0, y: 0 } },
    { id: 'head',  name: 'head',  parentId: 'body',  length: 25,  angle: 0,             position: { x: 0, y: -20 } },
    { id: 'beak',  name: 'beak',  parentId: 'head',  length: 15,  angle: 0,             position: { x: 0, y: 0 } },
    { id: 'wingTopL', name: 'wingTopL', parentId: 'body', length: 60, angle: -Math.PI / 2, position: { x: -10, y: 0 } },
    { id: 'wingBotL', name: 'wingBotL', parentId: 'wingTopL', length: 50, angle: 0,       position: { x: 0, y: 0 } },
    { id: 'wingTopR', name: 'wingTopR', parentId: 'body', length: 60, angle: Math.PI / 2,  position: { x: 10, y: 0 } },
    { id: 'wingBotR', name: 'wingBotR', parentId: 'wingTopR', length: 50, angle: 0,       position: { x: 0, y: 0 } },
    { id: 'tail',  name: 'tail',  parentId: 'body',  length: 40,  angle: Math.PI,       position: { x: 0, y: 0 } },
  ]);
  return { id: 'char_bird', name: 'Bird', bones, rootBoneId: 'root', clips: {}, activeClipId: 'idle', ikChains: [] };
}

export function makePixelHero(): Character {
  const bones = makeBones([
    { id: 'root', name: 'root', parentId: null,   length: 0,  angle: 0,              position: { x: 0, y: 0 } },
    { id: 'body', name: 'body', parentId: 'root', length: 60, angle: -Math.PI / 2,   position: { x: 0, y: 0 } },
    { id: 'head', name: 'head', parentId: 'body', length: 24, angle: 0,              position: { x: 0, y: 0 } },
    { id: 'armL',      name: 'armL',      parentId: 'body', length: 18, angle: Math.PI / 2 + 0.25, position: { x: 0, y: -44 } },
    { id: 'armLowerL', name: 'armLowerL', parentId: 'armL', length: 18, angle: 0,                   position: { x: 0, y: 0 } },
    { id: 'armR',      name: 'armR',      parentId: 'body', length: 18, angle: Math.PI / 2 - 0.25, position: { x: 0, y: -44 } },
    { id: 'armLowerR', name: 'armLowerR', parentId: 'armR', length: 18, angle: 0,                   position: { x: 0, y: 0 } },
    { id: 'legL',      name: 'legL',      parentId: 'root', length: 20, angle: Math.PI / 2 + 0.1,  position: { x: -8, y: 60 } },
    { id: 'legLowerL', name: 'legLowerL', parentId: 'legL', length: 20, angle: 0,                   position: { x: 0, y: 0 } },
    { id: 'legR',      name: 'legR',      parentId: 'root', length: 20, angle: Math.PI / 2 - 0.1,  position: { x: 8, y: 60 } },
    { id: 'legLowerR', name: 'legLowerR', parentId: 'legR', length: 20, angle: 0,                   position: { x: 0, y: 0 } },
  ]);
  const ikChains: IKChain[] = [
    { id: 'ik_armL', name: 'بازوی چپ', boneIds: ['armL', 'armLowerL'], endBoneId: 'armLowerL', enabled: false, solver: 'twoBone' },
    { id: 'ik_armR', name: 'بازوی راست', boneIds: ['armR', 'armLowerR'], endBoneId: 'armLowerR', enabled: false, solver: 'twoBone' },
    { id: 'ik_legL', name: 'پای چپ', boneIds: ['legL', 'legLowerL'], endBoneId: 'legLowerL', enabled: true, solver: 'twoBone' },
    { id: 'ik_legR', name: 'پای راست', boneIds: ['legR', 'legLowerR'], endBoneId: 'legLowerR', enabled: true, solver: 'twoBone' },
  ];
  return {
    id: 'char_pixelhero',
    name: 'Pixel Hero',
    bones,
    rootBoneId: 'root',
    clips: {},
    activeClipId: 'idle',
    ikChains,
  };
}

export function getAllSampleCharacters(): Character[] {
  return [makeStickman(), makeFullHuman(), makeRobot(), makeBird(), makePixelHero()];
}
