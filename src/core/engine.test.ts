import { describe, expect, it } from 'vitest';
import { AnimationEngine } from './engine';
import { createKeyframe } from './animation';
import { createProject, deserialize, serialize } from './serialization';
import type { Character } from './types';

function makeCharacter(): Character {
  const bones = {
    root: { id: 'root', name: 'root', parentId: null, length: 10, angle: 0, position: { x: 0, y: 0 } },
  };
  const clip = (id: string, angle: number) => ({
    id,
    name: id,
    duration: 2,
    loop: true,
    keyframes: [createKeyframe(0, { root: { angle, position: { x: 0, y: 0 } } }, { type: 'linear' })],
  });
  return {
    id: 'c',
    name: 'C',
    bones,
    rootBoneId: 'root',
    clips: { idle: clip('idle', 0), walk: clip('walk', 1) },
    activeClipId: 'idle',
    ikChains: [],
  };
}

describe('AnimationEngine crossfade', () => {
  it('blends from the old clip to the new clip over the duration', () => {
    const engine = new AnimationEngine(makeCharacter());
    engine.crossfadeTo('walk', 1);
    expect(engine.isCrossfading).toBe(true);
    expect(engine.getCurrentPose().root.angle).toBeCloseTo(0);

    engine.play();
    engine.update(1000);
    for (let t = 1100; t <= 1500; t += 100) engine.update(t);
    expect(engine.getCurrentPose().root.angle).toBeCloseTo(0.5, 2);

    for (let t = 1600; t <= 2100; t += 100) engine.update(t);
    expect(engine.isCrossfading).toBe(false);
    expect(engine.getCurrentPose().root.angle).toBeCloseTo(1);
  });

  it('setClip cancels an active crossfade', () => {
    const engine = new AnimationEngine(makeCharacter());
    engine.crossfadeTo('walk', 1);
    engine.setClip('idle');
    expect(engine.isCrossfading).toBe(false);
    expect(engine.getCurrentPose().root.angle).toBe(0);
  });
});

describe('AnimationEngine layers', () => {
  it('blends only the selected subtree and starts unkeyed bones at their rest pose', () => {
    const character = makeCharacter();
    character.bones.arm = {
      id: 'arm', name: 'Arm', parentId: 'root', length: 5, angle: 0, position: { x: 2, y: 0 },
    };
    character.bones.hand = {
      id: 'hand', name: 'Hand', parentId: 'arm', length: 3, angle: 0, position: { x: 0, y: 0 },
    };
    Object.assign(character.clips.walk.keyframes[0].poses, {
      arm: { boneId: 'arm', angle: 2, position: { x: 6, y: 0 } },
      hand: { boneId: 'hand', angle: 1, position: { x: 0, y: 0 } },
    });
    character.animationLayers = [{ clipId: 'walk', weight: 0.5, enabled: true, rootBoneId: 'arm' }];

    const engine = new AnimationEngine(character);
    const pose = engine.getCurrentPose();
    expect(pose.root.angle).toBe(0);
    expect(pose.arm).toEqual({ angle: 1, position: { x: 4, y: 0 } });
    expect(pose.hand.angle).toBe(0.5);
    expect(engine.getCurrentBasePose().arm).toBeUndefined();
    expect(engine.getWorldBones({ arm: { angle: 0 } }).arm.start.x).toBeCloseTo(14);
  });

  it('preserves layer order and disabled state after reopening a project', () => {
    const character = makeCharacter();
    character.animationLayers = [
      { clipId: 'walk', weight: 1, enabled: true },
      { clipId: 'idle', weight: 0.5, enabled: true },
      { clipId: 'walk', weight: 1, enabled: false },
    ];
    const restored = deserialize(serialize(createProject('Layers', character)));
    const engine = new AnimationEngine(restored.characters[0]);
    expect(engine.getPoseAt(0, 'idle').root.angle).toBeCloseTo(0.5);
  });
});
