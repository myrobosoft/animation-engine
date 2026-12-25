import type { Character, Bone } from './types';
import { makeStickman, makeFullHuman, makeRobot, makeBird, makePixelHero } from './sampleCharacters';
import { getAllSampleClips } from './sampleAnimations';
import { attachPixelHeroSprites } from './pixelSprites';

export interface CharacterPreset {
  id: string;
  name: string;
  description: string;
  build: () => Character;
}

function clone(character: Character): Character {
  return JSON.parse(JSON.stringify(character)) as Character;
}

function scaleBones(character: Character, factor: number): void {
  for (const bone of Object.values(character.bones)) {
    bone.length *= factor;
    bone.position = { x: bone.position.x * factor, y: bone.position.y * factor };
  }
}

function rename(character: Character, id: string, name: string): Character {
  character.id = id;
  character.name = name;
  return character;
}

function addBone(character: Character, bone: Bone): void {
  character.bones[bone.id] = bone;
}

function variant(base: () => Character, id: string, name: string, mutate?: (c: Character) => void): Character {
  const c = clone(base());
  rename(c, `char_lib_${id}`, name);
  c.clips = {};
  c.activeClipId = 'idle';
  mutate?.(c);
  return c;
}

function makeSlime(): Character {
  return {
    id: 'char_lib_slime',
    name: 'Slime',
    rootBoneId: 'root',
    activeClipId: 'idle',
    clips: {},
    ikChains: [],
    bones: {
      root: { id: 'root', name: 'root', parentId: null, length: 0, angle: 0, position: { x: 0, y: 0 } },
      body: { id: 'body', name: 'body', parentId: 'root', length: 55, angle: -Math.PI / 2, position: { x: 0, y: 0 } },
      eyeL: { id: 'eyeL', name: 'eyeL', parentId: 'body', length: 12, angle: -Math.PI / 4, position: { x: 0, y: -38 } },
      eyeR: { id: 'eyeR', name: 'eyeR', parentId: 'body', length: 12, angle: -Math.PI / 4, position: { x: 0, y: -38 } },
      mouth: { id: 'mouth', name: 'mouth', parentId: 'body', length: 18, angle: 0, position: { x: 0, y: -30 } },
      blobL: { id: 'blobL', name: 'blobL', parentId: 'root', length: 24, angle: Math.PI / 2 + 0.7, position: { x: -18, y: 52 } },
      blobR: { id: 'blobR', name: 'blobR', parentId: 'root', length: 24, angle: Math.PI / 2 - 0.7, position: { x: 18, y: 52 } },
    },
  };
}

function makeGhost(): Character {
  return {
    id: 'char_lib_ghost',
    name: 'Ghost',
    rootBoneId: 'root',
    activeClipId: 'idle',
    clips: {},
    ikChains: [],
    bones: {
      root: { id: 'root', name: 'root', parentId: null, length: 0, angle: 0, position: { x: 0, y: 0 } },
      body: { id: 'body', name: 'body', parentId: 'root', length: 75, angle: -Math.PI / 2, position: { x: 0, y: 0 } },
      head: { id: 'head', name: 'head', parentId: 'body', length: 38, angle: 0, position: { x: 0, y: 0 } },
      armL: { id: 'armL', name: 'armL', parentId: 'body', length: 45, angle: Math.PI / 2 + 0.6, position: { x: 0, y: -52 } },
      armR: { id: 'armR', name: 'armR', parentId: 'body', length: 45, angle: Math.PI / 2 - 0.6, position: { x: 0, y: -52 } },
      tail: { id: 'tail', name: 'tail', parentId: 'root', length: 55, angle: Math.PI / 2, position: { x: 0, y: 0 } },
      wisp: { id: 'wisp', name: 'wisp', parentId: 'tail', length: 30, angle: -0.6, position: { x: 0, y: 0 } },
    },
  };
}

function makeDino(): Character {
  return {
    id: 'char_lib_dino',
    name: 'Dino',
    rootBoneId: 'root',
    activeClipId: 'idle',
    clips: {},
    ikChains: [],
    bones: {
      root: { id: 'root', name: 'root', parentId: null, length: 0, angle: 0, position: { x: 0, y: 0 } },
      body: { id: 'body', name: 'body', parentId: 'root', length: 85, angle: 0, position: { x: 0, y: 0 } },
      neck: { id: 'neck', name: 'neck', parentId: 'body', length: 45, angle: -Math.PI / 3, position: { x: 0, y: -10 } },
      head: { id: 'head', name: 'head', parentId: 'neck', length: 38, angle: Math.PI / 6, position: { x: 0, y: 0 } },
      tail: { id: 'tail', name: 'tail', parentId: 'root', length: 70, angle: Math.PI - 0.25, position: { x: 0, y: -20 } },
      tailTip: { id: 'tailTip', name: 'tailTip', parentId: 'tail', length: 45, angle: 0.5, position: { x: 0, y: 0 } },
      armL: { id: 'armL', name: 'armL', parentId: 'body', length: 25, angle: Math.PI / 2 + 0.5, position: { x: 0, y: -10 } },
      armR: { id: 'armR', name: 'armR', parentId: 'body', length: 25, angle: Math.PI / 2 - 0.5, position: { x: 0, y: -10 } },
      legL: { id: 'legL', name: 'legL', parentId: 'root', length: 58, angle: Math.PI / 2 + 0.15, position: { x: -20, y: 20 } },
      legR: { id: 'legR', name: 'legR', parentId: 'root', length: 58, angle: Math.PI / 2 - 0.15, position: { x: 20, y: 20 } },
    },
  };
}

function makeAlien(): Character {
  return {
    id: 'char_lib_alien',
    name: 'Alien',
    rootBoneId: 'root',
    activeClipId: 'idle',
    clips: {},
    ikChains: [],
    bones: {
      root: { id: 'root', name: 'root', parentId: null, length: 0, angle: 0, position: { x: 0, y: 0 } },
      body: { id: 'body', name: 'body', parentId: 'root', length: 75, angle: -Math.PI / 2, position: { x: 0, y: 0 } },
      head: { id: 'head', name: 'head', parentId: 'body', length: 46, angle: 0, position: { x: 0, y: 0 } },
      antennaL: { id: 'antennaL', name: 'antennaL', parentId: 'head', length: 30, angle: -1.2, position: { x: 0, y: 0 } },
      antennaR: { id: 'antennaR', name: 'antennaR', parentId: 'head', length: 30, angle: 1.2, position: { x: 0, y: 0 } },
      armL: { id: 'armL', name: 'armL', parentId: 'body', length: 48, angle: Math.PI / 2 + 0.4, position: { x: 0, y: -52 } },
      armR: { id: 'armR', name: 'armR', parentId: 'body', length: 48, angle: Math.PI / 2 - 0.4, position: { x: 0, y: -52 } },
      legL: { id: 'legL', name: 'legL', parentId: 'root', length: 62, angle: Math.PI / 2 + 0.2, position: { x: -14, y: 75 } },
      legR: { id: 'legR', name: 'legR', parentId: 'root', length: 62, angle: Math.PI / 2 - 0.2, position: { x: 14, y: 75 } },
    },
  };
}

function makeSnowman(): Character {
  return {
    id: 'char_lib_snowman',
    name: 'Snowman',
    rootBoneId: 'root',
    activeClipId: 'idle',
    clips: {},
    ikChains: [],
    bones: {
      root: { id: 'root', name: 'root', parentId: null, length: 0, angle: 0, position: { x: 0, y: 0 } },
      body: { id: 'body', name: 'body', parentId: 'root', length: 70, angle: -Math.PI / 2, position: { x: 0, y: 0 } },
      head: { id: 'head', name: 'head', parentId: 'body', length: 34, angle: 0, position: { x: 0, y: 0 } },
      nose: { id: 'nose', name: 'nose', parentId: 'head', length: 22, angle: 0, position: { x: 0, y: 0 } },
      armL: { id: 'armL', name: 'armL', parentId: 'body', length: 55, angle: -Math.PI / 2 - 0.4, position: { x: 0, y: -50 } },
      armR: { id: 'armR', name: 'armR', parentId: 'body', length: 55, angle: -Math.PI / 2 + 0.4, position: { x: 0, y: -50 } },
      hat: { id: 'hat', name: 'hat', parentId: 'head', length: 26, angle: -Math.PI / 2, position: { x: 0, y: 0 } },
    },
  };
}

export const CHARACTER_PRESETS: CharacterPreset[] = [
  { id: 'stickman', name: 'Stickman', description: 'کاراکتر خطی ساده', build: () => variant(makeStickman, 'stickman', 'Stickman') },
  { id: 'fullhuman', name: 'Full Human', description: 'انسان کامل با IK دست/پا و کلیپ‌های آماده', build: () => variant(makeFullHuman, 'fullhuman', 'Full Human') },
  { id: 'robot', name: 'Robot', description: 'ربات با آنتن و بازوهای مفصل‌دار', build: () => variant(makeRobot, 'robot', 'Robot') },
  { id: 'bird', name: 'Bird', description: 'پرنده با بال‌های دو مفصلی', build: () => variant(makeBird, 'bird', 'Bird') },
  {
    id: 'pixelhero',
    name: 'Pixel Hero',
    description: 'قهرمان پیکسلی با اسپرایت‌های استخوانی',
    build: () => {
      const c = variant(makePixelHero, 'pixelhero', 'Pixel Hero');
      attachPixelHeroSprites(c);
      return c;
    },
  },
  {
    id: 'chibi',
    name: 'Chibi Hero',
    description: 'قهرمان کوچک و بامزه',
    build: () =>
      variant(makeFullHuman, 'chibi', 'Chibi Hero', (c) => {
        scaleBones(c, 0.72);
        if (c.bones.head) c.bones.head.length = 42;
        if (c.bones.chest) c.bones.chest.length = 22;
      }),
  },
  {
    id: 'knight',
    name: 'Knight',
    description: 'شوالیه با شنل و بازوی شمشیرزن',
    build: () =>
      variant(makeFullHuman, 'knight', 'Knight', (c) => {
        addBone(c, { id: 'cape', name: 'cape', parentId: 'chest', length: 75, angle: Math.PI / 2 + 0.55, position: { x: 0, y: 0 } });
        addBone(c, { id: 'sword', name: 'sword', parentId: 'lowerArmR', length: 55, angle: 0, position: { x: 0, y: 0 } });
      }),
  },
  {
    id: 'mage',
    name: 'Mage',
    description: 'جادوگر با کلاه و عصای جادویی',
    build: () =>
      variant(makeFullHuman, 'mage', 'Mage', (c) => {
        addBone(c, { id: 'hat', name: 'hat', parentId: 'head', length: 48, angle: -Math.PI / 2, position: { x: 0, y: 0 } });
        addBone(c, { id: 'staff', name: 'staff', parentId: 'lowerArmL', length: 85, angle: -Math.PI / 2, position: { x: 0, y: 0 } });
      }),
  },
  {
    id: 'ninja',
    name: 'Ninja',
    description: 'نینجای چابک با شال و کاتانا',
    build: () =>
      variant(makeFullHuman, 'ninja', 'Ninja', (c) => {
        scaleBones(c, 0.92);
        addBone(c, { id: 'scarf', name: 'scarf', parentId: 'neck', length: 55, angle: Math.PI, position: { x: 0, y: 0 } });
        addBone(c, { id: 'katana', name: 'katana', parentId: 'lowerArmR', length: 62, angle: Math.PI - 0.4, position: { x: 0, y: 0 } });
      }),
  },
  {
    id: 'zombie',
    name: 'Zombie',
    description: 'زامبی خمیده با بازوهای جلو',
    build: () =>
      variant(makeFullHuman, 'zombie', 'Zombie', (c) => {
        if (c.bones.spine) c.bones.spine.angle += 0.28;
        if (c.bones.neck) c.bones.neck.angle += 0.15;
        if (c.bones.upperArmL) c.bones.upperArmL.angle = -Math.PI / 2 + 0.35;
        if (c.bones.upperArmR) c.bones.upperArmR.angle = -Math.PI / 2 - 0.25;
        if (c.bones.lowerArmL) c.bones.lowerArmL.angle = 0.35;
        if (c.bones.lowerArmR) c.bones.lowerArmR.angle = -0.35;
      }),
  },
  {
    id: 'goblin',
    name: 'Goblin',
    description: 'گابلین کوچک با گوش‌های بلند',
    build: () =>
      variant(makeFullHuman, 'goblin', 'Goblin', (c) => {
        scaleBones(c, 0.6);
        addBone(c, { id: 'earL', name: 'earL', parentId: 'head', length: 24, angle: Math.PI, position: { x: 0, y: 0 } });
        addBone(c, { id: 'earR', name: 'earR', parentId: 'head', length: 24, angle: 0, position: { x: 0, y: 0 } });
      }),
  },
  {
    id: 'giant',
    name: 'Giant',
    description: 'غول بزرگ‌جثه',
    build: () =>
      variant(makeFullHuman, 'giant', 'Giant', (c) => {
        scaleBones(c, 1.5);
      }),
  },
  { id: 'slime', name: 'Slime', description: 'موجود ژله‌ای با چشم و شاخک', build: () => makeSlime() },
  { id: 'ghost', name: 'Ghost', description: 'روح شناور با دُم موج‌دار', build: () => makeGhost() },
  { id: 'dino', name: 'Dino', description: 'دایناسور با دُم و گردن بلند', build: () => makeDino() },
  { id: 'alien', name: 'Alien', description: 'بیگانه با دو آنتن', build: () => makeAlien() },
  { id: 'snowman', name: 'Snowman', description: 'آدم‌برفی با کلاه و بینی هویجی', build: () => makeSnowman() },
];

/** یک کاراکتر آماده با شناسهٔ جدید و کلیپ‌های پیش‌فرض می‌سازد. */
export function createLibraryCharacter(presetId: string, uniqueSuffix: string = String(Date.now())): Character {
  const preset = CHARACTER_PRESETS.find((p) => p.id === presetId);
  if (!preset) throw new Error(`کاراکتر آمادهٔ «${presetId}» پیدا نشد`);
  const character = preset.build();
  character.id = `${character.id}_${uniqueSuffix}`;
  character.clips = getAllSampleClips(character);
  character.activeClipId = 'idle';
  return character;
}
