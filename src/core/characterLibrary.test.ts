import { describe, expect, it } from 'vitest';
import { CHARACTER_PRESETS, createLibraryCharacter } from './characterLibrary';

describe('character library', () => {
  it('provides 10+ unique ready characters', () => {
    expect(CHARACTER_PRESETS.length).toBeGreaterThanOrEqual(10);
    const ids = new Set(CHARACTER_PRESETS.map((p) => p.id));
    const names = new Set(CHARACTER_PRESETS.map((p) => p.name));
    expect(ids.size).toBe(CHARACTER_PRESETS.length);
    expect(names.size).toBe(CHARACTER_PRESETS.length);
  });

  it('builds valid characters with hierarchy, clips and unique ids', () => {
    for (const preset of CHARACTER_PRESETS) {
      const character = createLibraryCharacter(preset.id, 'test');
      expect(character.id.startsWith('char_lib_')).toBe(true);
      expect(character.id.endsWith('_test')).toBe(true);
      expect(character.rootBoneId).toBe('root');
      expect(character.bones.root).toBeDefined();
      for (const bone of Object.values(character.bones)) {
        if (bone.parentId !== null) expect(character.bones[bone.parentId]).toBeDefined();
        for (const key of ['length', 'angle'] as const) expect(Number.isFinite(bone[key])).toBe(true);
        expect(Number.isFinite(bone.position.x)).toBe(true);
        expect(Number.isFinite(bone.position.y)).toBe(true);
      }
      expect(Object.keys(character.clips)).toEqual(expect.arrayContaining(['idle', 'walk', 'run', 'jump', 'wave']));
      expect(character.activeClipId).toBe('idle');
      const kf = character.clips.idle.keyframes[0];
      expect(Object.keys(kf.poses).sort()).toEqual(Object.keys(character.bones).sort());
    }
  });

  it('creates independent copies and rejects unknown presets', () => {
    const a = createLibraryCharacter('knight', 'a');
    const b = createLibraryCharacter('knight', 'b');
    a.bones.cape.length = 999;
    expect(b.bones.cape.length).toBe(75);
    expect(() => createLibraryCharacter('does-not-exist')).toThrow();
  });

  it('attaches pixel sprites only to the pixel hero preset', () => {
    const hero = createLibraryCharacter('pixelhero', 'x');
    expect(Object.values(hero.bones).some((b) => b.sprite)).toBe(true);
    const knight = createLibraryCharacter('knight', 'x');
    expect(Object.values(knight.bones).some((b) => b.sprite)).toBe(false);
  });
});
