import { describe, expect, it } from 'vitest';
import { AnimationEngine } from './engine';
import { createKeyframe } from './animation';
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
