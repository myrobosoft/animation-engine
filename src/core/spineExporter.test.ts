import { describe, expect, it } from 'vitest';
import {
  buildSpineSkeleton,
  exportProjectToSpineJSON,
  exportToSpineJSON,
  type SpineSkeleton,
} from './spineExporter';
import { makeFullHuman, makePixelHero } from './sampleCharacters';
import { attachPixelHeroSprites } from './pixelSprites';
import { buildSampleProject } from './sampleLoader';
import type { Character } from './types';

function parse(json: string): SpineSkeleton {
  return JSON.parse(json) as SpineSkeleton;
}

describe('spine exporter', () => {
  it('maps the bone hierarchy with parent-first ordering and degree rotations', () => {
    const character = makeFullHuman();
    const spine = buildSpineSkeleton(character);
    expect(spine.skeleton.spine).toBe('4.2.0');
    expect(spine.bones).toHaveLength(Object.keys(character.bones).length);

    const names = spine.bones.map((b) => b.name);
    expect(names[0]).toBe('root');
    expect(names.indexOf('hip')).toBeLessThan(names.indexOf('spine'));
    expect(names.indexOf('spine')).toBeLessThan(names.indexOf('chest'));
    expect(names.indexOf('upperLegL')).toBeLessThan(names.indexOf('lowerLegL'));

    const root = spine.bones.find((b) => b.name === 'root')!;
    expect(root.parent).toBeUndefined();
    const hip = spine.bones.find((b) => b.name === 'hip')!;
    expect(hip.parent).toBe('root');
    expect(hip.rotation).toBeCloseTo(90, 2);
    const spineBone = spine.bones.find((b) => b.name === 'spine')!;
    expect(spineBone.parent).toBe('hip');
    expect(spineBone.rotation).toBeCloseTo(0, 4);
  });

  it('exports every clip with rotate keys and easing curves', () => {
    const project = buildSampleProject();
    const hero = project.characters.find((c) => c.id === 'char_fullhuman')!;
    const spine = parse(exportToSpineJSON(hero));
    expect(Object.keys(spine.animations)).toEqual(expect.arrayContaining(['idle', 'walk', 'run', 'jump']));

    const clip = hero.clips['walk'];
    const walk = spine.animations['walk'];
    const leg = walk.bones['upperLegL'];
    expect(leg.rotate).toHaveLength(clip.keyframes.length);
    expect(leg.rotate![0].time).toBe(0);
    expect(leg.rotate![0].angle).toBeLessThan(0);
    expect(leg.rotate![0].curve).toEqual([0.42, 0, 0.58, 1]);
    expect(leg.rotate![leg.rotate!.length - 1].curve).toBeUndefined();
  });

  it('uses custom bezier curves and skips unchanged translations', () => {
    const character: Character = {
      id: 'c',
      name: 'C',
      rootBoneId: 'root',
      activeClipId: 'a',
      ikChains: [],
      bones: {
        root: { id: 'root', name: 'root', parentId: null, length: 0, angle: 0, position: { x: 0, y: 0 } },
        arm: { id: 'arm', name: 'arm', parentId: 'root', length: 20, angle: Math.PI / 2, position: { x: 0, y: 0 } },
      },
      clips: {
        a: {
          id: 'a',
          name: 'a',
          duration: 1,
          loop: true,
          keyframes: [
            {
              time: 0,
              easing: { type: 'bezier', bezier: { x1: 0.1, y1: 0.2, x2: 0.3, y2: 0.4 } },
              poses: {
                root: { boneId: 'root', angle: 0, position: { x: 0, y: 0 } },
                arm: { boneId: 'arm', angle: Math.PI / 2 + 0.5, position: { x: 0, y: 0 } },
              },
            },
            {
              time: 1,
              easing: { type: 'linear' },
              poses: {
                root: { boneId: 'root', angle: 0, position: { x: 0, y: 0 } },
                arm: { boneId: 'arm', angle: Math.PI / 2, position: { x: 10, y: -5 } },
              },
            },
          ],
        },
      },
    };
    const spine = buildSpineSkeleton(character);
    const track = spine.animations['a'].bones['arm'];
    expect(track.rotate![0].curve).toEqual([0.1, 0.2, 0.3, 0.4]);
    expect(track.translate).toHaveLength(1);
    expect(track.translate![0]).toMatchObject({ time: 1, x: 10, y: 5 });
  });

  it('exports pixel hero sprite slots and skin attachments', () => {
    const hero = makePixelHero();
    attachPixelHeroSprites(hero);
    const spine = buildSpineSkeleton(hero);
    const spriteBones = Object.values(hero.bones).filter((b) => b.sprite);
    expect(spine.slots).toHaveLength(spriteBones.length);

    const bodySlot = spine.slots.find((s) => s.bone === 'body')!;
    expect(bodySlot.name).toBe('body_slot');
    expect(bodySlot.attachment).toBe('px_body');
    expect(spine.skins[0].name).toBe('default');
    expect(spine.skins[0].attachments['body_slot']['px_body']).toMatchObject({
      width: 32,
      height: 32,
    });
  });

  it('selects the requested or active character for project export', () => {
    const project = buildSampleProject();
    const active = project.characters.find((c) => c.id === project.activeCharacterId)!;
    expect(parse(exportProjectToSpineJSON(project)).bones.length).toBe(Object.keys(active.bones).length);

    const pixel = project.characters.find((c) => c.id === 'char_pixelhero')!;
    const exported = parse(exportProjectToSpineJSON(project, pixel.id));
    expect(exported.bones.some((b) => b.name === 'armLowerL')).toBe(true);

    expect(() => exportProjectToSpineJSON({ characters: [] })).toThrow();
  });
});
