import type { Project, Character } from './types';
import { CURRENT_VERSION } from './serialization';
import { makeStickman, makeFullHuman, makeRobot, makeBird, makePixelHero } from './sampleCharacters';
import { getAllSampleClips } from './sampleAnimations';
import { makeSampleScene, makeSampleMapDataUrl, makeSampleSoundDataUrl, SAMPLE_SOUND_ASSET_ID } from './sampleScene';
import { attachPixelHeroSprites, makePixelHeroAssets } from './pixelSprites';

export function buildSampleProject(): Project {
  const now = Date.now();
  const characters: Character[] = [makeStickman(), makeFullHuman(), makeRobot(), makeBird(), makePixelHero()];
  const pixelHero = characters[4];
  attachPixelHeroSprites(pixelHero);
  for (const c of characters) {
    c.clips = getAllSampleClips(c);
    c.activeClipId = 'idle';
  }
  const mapAssetId = 'img_sample_map';
  const assets: Record<string, string> = {
    [mapAssetId]: makeSampleMapDataUrl(),
    [SAMPLE_SOUND_ASSET_ID]: makeSampleSoundDataUrl(),
    ...makePixelHeroAssets(),
  };
  const scene = makeSampleScene(characters[1], characters[2], mapAssetId, pixelHero);
  return {
    version: CURRENT_VERSION, id: crypto.randomUUID?.() ?? `sample_${now}`,
    name: 'Sample Project', createdAt: now, updatedAt: now,
    characters, activeCharacterId: characters[1].id,
    scenes: [scene], activeSceneId: scene.id, assets,
    exportSettings: { format: 'webm', fps: 30, width: 1280, height: 720, bitrate: 5_000_000 },
  };
}

export function getClipsForCharacter(characterId: string, project: Project): Record<string, any> {
  const char = project.characters.find((c) => c.id === characterId);
  return char ? char.clips : {};
}
