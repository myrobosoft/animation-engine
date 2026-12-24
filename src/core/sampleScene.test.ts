import { describe, expect, it } from 'vitest';
import { buildSampleProject } from './sampleLoader';
import { makePixelHero } from './sampleCharacters';
import { makeSampleSoundDataUrl, SAMPLE_SOUND_ASSET_ID } from './sampleScene';

describe('sample project', () => {
  it('gives the pixel hero two-bone IK chains for arms and legs', () => {
    const hero = makePixelHero();
    expect(hero.ikChains.map((c) => c.id).sort()).toEqual(['ik_armL', 'ik_armR', 'ik_legL', 'ik_legR']);
    for (const chain of hero.ikChains) {
      expect(chain.boneIds).toHaveLength(2);
      for (const boneId of chain.boneIds) expect(hero.bones[boneId]).toBeDefined();
      expect(hero.bones[chain.endBoneId]).toBeDefined();
    }
    expect(hero.ikChains.filter((c) => c.enabled).map((c) => c.id).sort()).toEqual(['ik_legL', 'ik_legR']);
  });

  it('places the pixel hero in the sample scene and wires its sprites', () => {
    const project = buildSampleProject();
    const scene = project.scenes[0];
    const pixelHero = project.characters.find((c) => c.id === 'char_pixelhero')!;
    const obj = scene.objects.find((o) => o.type === 'character' && o.characterId === pixelHero.id);
    expect(obj).toBeDefined();
    expect(pixelHero.bones.legL.sprite?.imageId).toBe('px_leg');
    expect(project.assets['px_legLower']).toMatch(/^data:image\/svg\+xml;base64,/);
  });

  it('adds a playable sound asset and a sound event to the sample scene', () => {
    const project = buildSampleProject();
    const scene = project.scenes[0];
    const soundEvent = scene.events.find((e) => e.type === 'sound');
    expect(soundEvent?.assetId).toBe(SAMPLE_SOUND_ASSET_ID);
    expect(project.assets[SAMPLE_SOUND_ASSET_ID]).toBe(makeSampleSoundDataUrl());
    expect(project.assets[SAMPLE_SOUND_ASSET_ID].startsWith('data:audio/wav;base64,')).toBe(true);

    const bytes = atob(project.assets[SAMPLE_SOUND_ASSET_ID].split(',')[1]);
    expect(bytes.slice(0, 4)).toBe('RIFF');
    expect(bytes.slice(8, 12)).toBe('WAVE');
  });
});
