import { describe, expect, it } from 'vitest';
import { computeWorldBones, pickBoneByJoint, pickBoneBySegment } from './skeleton';
import type { Bone } from './types';

const bones: Record<string, Bone> = {
  root: { id: 'root', name: 'root', parentId: null, length: 10, angle: 0, position: { x: 0, y: 0 } },
  child: { id: 'child', name: 'child', parentId: 'root', length: 5, angle: Math.PI / 2, position: { x: 0, y: 0 } },
};

describe('computeWorldBones', () => {
  it('chains child bones from the parent end with accumulated angle', () => {
    const world = computeWorldBones(bones, 'root');
    expect(world.root.end.x).toBeCloseTo(10);
    expect(world.child.start.x).toBeCloseTo(10);
    expect(world.child.angleWorld).toBeCloseTo(Math.PI / 2);
    expect(world.child.end.y).toBeCloseTo(5);
  });

  it('applies pose overrides', () => {
    const world = computeWorldBones(bones, 'root', { root: { angle: Math.PI / 2 } });
    expect(world.root.end.y).toBeCloseTo(10);
    expect(world.child.angleWorld).toBeCloseTo(Math.PI);
  });
});

describe('pickBoneByJoint', () => {
  it('returns the nearest joint within radius', () => {
    const world = computeWorldBones(bones, 'root');
    expect(pickBoneByJoint(world, { x: 10, y: 4.5 }, 2)).toEqual({ boneId: 'child', joint: 'end' });
    expect(pickBoneByJoint(world, { x: 50, y: 50 }, 2)).toBeNull();
  });
});

describe('pickBoneBySegment', () => {
  it('targets the closest bone body and rejects points beyond its ends', () => {
    const world = computeWorldBones(bones, 'root');
    expect(pickBoneBySegment(world, { x: 5, y: 1 }, 2)).toBe('root');
    expect(pickBoneBySegment(world, { x: 9.5, y: 3 }, 2)).toBe('child');
    expect(pickBoneBySegment(world, { x: 15, y: 7 }, 2)).toBeNull();
  });
});
