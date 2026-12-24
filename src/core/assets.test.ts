import { describe, expect, it } from 'vitest';
import { deleteAsset, formatBytes, getAssetKind, getAssetUsages, listProjectAssets } from './assets';
import { buildSampleProject } from './sampleLoader';
import { makePixelHero } from './sampleCharacters';
import { attachPixelHeroSprites } from './pixelSprites';
import { createProject } from './serialization';

describe('asset browser helpers', () => {
  it('detects asset kinds and estimates decoded byte size', () => {
    expect(getAssetKind('data:image/png;base64,AAAA')).toBe('image');
    expect(getAssetKind('data:audio/wav;base64,AAAA')).toBe('audio');
    expect(getAssetKind('hello')).toBe('other');
    const entries = listProjectAssets({ assets: { a: 'data:text/plain;base64,AAAA', b: 'data:image/png;base64,AAA=' } });
    expect(entries.map((e) => e.kind)).toEqual(['other', 'image']);
    expect(entries[0].bytes).toBe(3);
    expect(entries[1].bytes).toBe(2);
    expect(formatBytes(1536)).toBe('1.5 KB');
    expect(formatBytes(2 * 1024 * 1024)).toBe('2.00 MB');
  });

  it('reports sprite, map and event usages for an asset', () => {
    const project = buildSampleProject();
    const entries = listProjectAssets(project);
    expect(entries.length).toBeGreaterThan(0);
    const jump = entries.find((e) => e.id === 'snd_jump')!;
    expect(jump.kind).toBe('audio');
    const jumpUsages = getAssetUsages(project, 'snd_jump');
    expect(jumpUsages.some((u) => u.kind === 'event')).toBe(true);
    expect(jumpUsages[0].label).toContain('Jump Sound');
  });

  it('deletes an asset together with its references', () => {
    const hero = makePixelHero();
    attachPixelHeroSprites(hero);
    const project = createProject('Assets', hero);
    const spriteAssetId = Object.values(hero.bones).find((b) => b.sprite)!.sprite!.imageId;
    expect(getAssetUsages(project, spriteAssetId).some((u) => u.kind === 'sprite')).toBe(true);
    deleteAsset(project, spriteAssetId);
    expect(project.assets[spriteAssetId]).toBeUndefined();
    expect(Object.values(hero.bones).some((b) => b.sprite?.imageId === spriteAssetId)).toBe(false);

    const sample = buildSampleProject();
    deleteAsset(sample, 'snd_jump');
    expect(sample.assets['snd_jump']).toBeUndefined();
    for (const scene of sample.scenes) {
      expect(scene.events.some((e) => e.assetId === 'snd_jump')).toBe(false);
    }
  });
});
