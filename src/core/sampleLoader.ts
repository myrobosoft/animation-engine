import type { Project, Character } from './types';
import { CURRENT_VERSION } from './serialization';
import {
  makeStickman,
  makeFullHuman,
  makeRobot,
  makeBird,
} from './sampleCharacters';
import {
  getAllSampleClips,
  buildClipLibrary,
} from './sampleAnimations';
import {
  makeSampleScene,
  makeSampleMapDataUrl,
} from './sampleScene';

/**
 * یک پروژه‌ی کامل نمونه می‌سازد:
 *  - ۴ کاراکتر
 *  - هر کاراکتر با ۸ انیمیشن
 *  - ۱ نقشه
 *  - ۱ صحنه با ۲ کاراکتر و دوربین و event
 */
export function buildSampleProject(): Project {
  const now = Date.now();

  // ۱. کاراکترها
  const stickman = makeStickman();
  const fullHuman = makeFullHuman();
  const robot = makeRobot();
  const bird = makeBird();
  const characters: Character[] = [stickman, fullHuman, robot, bird];

  // ۲. اعمال انیمیشن پیش‌فرض به هر کدام
  for (const c of characters) {
    const clips = getAllSampleClips(c);
    if (clips.idle) c.clip = clips.idle;
  }

  // ۳. نقشه
  const mapDataUrl = makeSampleMapDataUrl();
  const assets: Record<string, string> = {};
  const mapAssetId = 'img_sample_map';
  assets[mapAssetId] = mapDataUrl;

  // ۴. صحنه‌ی نمونه
  const scene = makeSampleScene(fullHuman, robot, mapAssetId);

  return {
    version: CURRENT_VERSION,
    id: crypto.randomUUID?.() ?? `sample_${now}`,
    name: 'Sample Project',
    createdAt: now,
    updatedAt: now,
    characters,
    activeCharacterId: fullHuman.id,
    scenes: [scene],
    activeSceneId: scene.id,
    assets,
    exportSettings: {
      format: 'webm',
      fps: 30,
      width: 1280,
      height: 720,
      bitrate: 5_000_000,
    },
  };
}

/** کل کتابخانه‌ی انیمیشن برای یک کاراکتر — برای استفاده در UI */
export function getClipsForCharacter(characterId: string, project: Project): Record<string, any> {
  const char = project.characters.find((c) => c.id === characterId);
  if (!char) return {};
  return buildClipLibrary(char);
}
