import { describe, expect, it } from 'vitest';
import { blendPoses, createKeyframe, ease, findKeyframePair, sampleClip } from './animation';
import type { AnimationClip } from './types';

const pose = (angle: number) => ({ bone: { angle, position: { x: angle, y: 0 } } });

const clip: AnimationClip = {
  id: 'c',
  name: 'c',
  duration: 2,
  loop: false,
  keyframes: [
    createKeyframe(0, pose(0), { type: 'linear' }),
    createKeyframe(1, pose(10), { type: 'linear' }),
  ],
};

describe('ease', () => {
  it('clamps and maps endpoints for every easing type', () => {
    for (const type of ['linear', 'easeInOut', 'easeIn', 'easeOut'] as const) {
      expect(ease(0, { type })).toBeCloseTo(0);
      expect(ease(1, { type })).toBeCloseTo(1);
      expect(ease(2, { type })).toBeCloseTo(1);
    }
  });

  it('supports legacy string easing and bezier handles', () => {
    expect(ease(0.5, 'linear')).toBeCloseTo(0.5);
    expect(ease(0.5, { type: 'bezier', bezier: { x1: 0, y1: 0, x2: 1, y2: 1 } })).toBeCloseTo(0.5, 3);
  });
});

describe('sampleClip', () => {
  it('interpolates between keyframes', () => {
    const sampled = sampleClip(clip, 0.5);
    expect(sampled.bone.angle).toBeCloseTo(5);
    expect(sampled.bone.position.x).toBeCloseTo(5);
  });

  it('holds the last keyframe past the end of a non-looping clip', () => {
    expect(sampleClip(clip, 5).bone.angle).toBeCloseTo(10);
  });

  it('wraps time for looping clips', () => {
    const looped = { ...clip, loop: true };
    expect(findKeyframePair(looped, 2.5).alpha).toBeCloseTo(0.5);
  });

  it('throws for clips without keyframes', () => {
    expect(() => sampleClip({ ...clip, keyframes: [] }, 0)).toThrow();
  });
});

describe('blendPoses', () => {
  it('interpolates positions and uses the shortest angle path', () => {
    const from = { bone: { angle: 3, position: { x: 0, y: 0 } } };
    const to = { bone: { angle: -3, position: { x: 10, y: 20 } } };
    const mid = blendPoses(from, to, 0.5);
    expect(Math.abs(mid.bone.angle)).toBeGreaterThan(3);
    expect(mid.bone.position.x).toBeCloseTo(5);
    expect(mid.bone.position.y).toBeCloseTo(10);
  });

  it('keeps bones that exist in only one pose', () => {
    const from = { a: { angle: 0, position: { x: 0, y: 0 } } };
    const to = { b: { angle: 1, position: { x: 1, y: 1 } } };
    const out = blendPoses(from, to, 0.5);
    expect(out.a.angle).toBe(0);
    expect(out.b.angle).toBe(1);
  });
});
