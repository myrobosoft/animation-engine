import { describe, expect, it } from 'vitest';
import { makePixelHero } from './sampleCharacters';
import { attachPixelHeroSprites, makePixelHeroAssets } from './pixelSprites';

describe('pixel hero sprites', () => {
  it('generates SVG data URLs for every body part', () => {
    const assets = makePixelHeroAssets();
    expect(Object.keys(assets).sort()).toEqual(['px_arm', 'px_body', 'px_head', 'px_leg']);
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
  });
});
