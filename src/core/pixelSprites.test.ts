import { describe, expect, it } from 'vitest';
import { makePixelHero } from './sampleCharacters';
import { attachPixelHeroSprites, DEFAULT_PIXEL_HERO_PALETTE, makePixelHeroAssets } from './pixelSprites';
import { createProject, deserialize, serialize } from './serialization';

describe('pixel hero sprites', () => {
  it('generates SVG data URLs for every body part', () => {
    const assets = makePixelHeroAssets();
    expect(Object.keys(assets).sort()).toEqual(['px_arm', 'px_armLower', 'px_body', 'px_head', 'px_leg', 'px_legLower']);
    for (const url of Object.values(assets)) {
      expect(url.startsWith('data:image/svg+xml;base64,')).toBe(true);
    }
  });

  it('attaches sprites with pivot and z-index to the hero bones', () => {
    const hero = makePixelHero();
    attachPixelHeroSprites(hero);
    expect(hero.bones.head.sprite?.imageId).toBe('px_head');
    expect(hero.bones.head.sprite?.pivot).toEqual({ x: 0, y: 0.5 });
    expect(hero.bones.head.sprite?.zIndex).toBe(3);
    expect(hero.bones.legL.sprite?.zIndex).toBe(0);
    expect(hero.bones.legLowerL.sprite?.imageId).toBe('px_legLower');
    expect(hero.bones.armLowerR.sprite?.imageId).toBe('px_armLower');
  });

  it('preserves the recolored sprite and palette when a project is reopened', () => {
    const character = makePixelHero();
    attachPixelHeroSprites(character);
    const project = createProject('Palette test', character);
    project.pixelHeroPalette = { ...DEFAULT_PIXEL_HERO_PALETTE, shirt: '#ff8800' };
    project.assets = makePixelHeroAssets(project.pixelHeroPalette);

    const restored = deserialize(serialize(project));
    const bodyId = restored.characters[0].bones.body.sprite!.imageId;
    const bodySvg = atob(restored.assets[bodyId].split(',')[1]);
    expect(restored.pixelHeroPalette?.shirt).toBe('#ff8800');
    expect(bodySvg).toContain('fill="#ff8800"');
    expect(restored.assets.px_head).toBe(makePixelHeroAssets().px_head);
  });
});
