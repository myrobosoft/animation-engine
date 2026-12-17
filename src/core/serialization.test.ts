import { describe, expect, it } from 'vitest';
import { CURRENT_VERSION, createProject, deserialize, serialize } from './serialization';
import type { Character } from './types';

const character: Character = {
  id: 'hero',
  name: 'Hero',
  bones: { root: { id: 'root', name: 'root', parentId: null, length: 10, angle: 0, position: { x: 0, y: 0 } } },
  rootBoneId: 'root',
  clips: { idle: { id: 'idle', name: 'idle', duration: 1, loop: true, keyframes: [] } },
  activeClipId: 'idle',
  ikChains: [],
};

describe('serialization', () => {
  it('round-trips a project', () => {
    const project = createProject('Test', character);
    const restored = deserialize(serialize(project));
    expect(restored.version).toBe(CURRENT_VERSION);
    expect(restored.characters[0].id).toBe('hero');
    expect(restored.activeSceneId).toBe(project.activeSceneId);
  });

  it('migrates a legacy single-clip project to the current version', () => {
    const legacy = {
      version: '1.0.0',
      characters: [{ ...character, clips: undefined, activeClipId: undefined, clip: character.clips.idle }],
      activeCharacterId: 'hero',
    };
    const project = deserialize(JSON.stringify(legacy));
    expect(project.version).toBe(CURRENT_VERSION);
    expect(project.characters[0].clips.idle).toBeDefined();
    expect(project.scenes).toHaveLength(1);
    expect(project.exportSettings?.fps).toBe(30);
  });

  it('rejects invalid JSON and invalid structure', () => {
    expect(() => deserialize('{')).toThrow();
    expect(() => deserialize(JSON.stringify({ version: CURRENT_VERSION, characters: [] }))).toThrow();
  });
});
