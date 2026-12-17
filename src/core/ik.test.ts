import { describe, expect, it } from 'vitest';
import { solveCCDIK, solveIK, solveTwoBoneIK } from './ik';
import { computeWorldBones } from './skeleton';
import type { Bone, IKChain } from './types';

function makeBone(id: string, parentId: string | null, length: number, angle = 0): Bone {
  return { id, name: id, parentId, length, angle, position: { x: 0, y: 0 } };
}

const twoBone: Record<string, Bone> = {
  a: makeBone('a', null, 10),
  b: makeBone('b', 'a', 10),
};

const chain2: IKChain = { id: 'c', name: 'c', boneIds: ['a', 'b'], endBoneId: 'b', enabled: true };

describe('solveTwoBoneIK', () => {
  it('reaches a reachable target', () => {
    const world = computeWorldBones(twoBone, 'a');
    const angles = solveTwoBoneIK(world, chain2, { x: 10, y: 0 }, twoBone);
    const solved = computeWorldBones(twoBone, 'a', {
      a: { angle: angles.a },
      b: { angle: angles.b },
    });
    expect(solved.b.end.x).toBeCloseTo(10, 1);
    expect(solved.b.end.y).toBeCloseTo(0, 1);
  });

  it('uses the pole target to choose the bend side', () => {
    const world = computeWorldBones(twoBone, 'a');
    const up = solveTwoBoneIK(world, { ...chain2, pole: { x: 0, y: -10 } }, { x: 10, y: 0 }, twoBone);
    const down = solveTwoBoneIK(world, { ...chain2, pole: { x: 0, y: 10 } }, { x: 10, y: 0 }, twoBone);
    const upWorld = computeWorldBones(twoBone, 'a', { a: { angle: up.a }, b: { angle: up.b } });
    const downWorld = computeWorldBones(twoBone, 'a', { a: { angle: down.a }, b: { angle: down.b } });
    expect(upWorld.b.start.y).toBeLessThan(0);
    expect(downWorld.b.start.y).toBeGreaterThan(0);
  });

  it('respects bone angle constraints', () => {
    const constrained = { ...twoBone, a: { ...twoBone.a, constraint: { minAngle: 0, maxAngle: 0 } } };
    const world = computeWorldBones(constrained, 'a');
    const angles = solveTwoBoneIK(world, chain2, { x: 10, y: 0 }, constrained);
    expect(angles.a).toBe(0);
  });
});

describe('solveCCDIK', () => {
  const threeBone: Record<string, Bone> = {
    a: makeBone('a', null, 10),
    b: makeBone('b', 'a', 10),
    c: makeBone('c', 'b', 10),
  };
  const chain3: IKChain = {
    id: 'c3', name: 'c3', boneIds: ['a', 'b', 'c'], endBoneId: 'c', enabled: true, solver: 'ccd',
  };

  it('reaches the target with a 3-bone chain', () => {
    const world = computeWorldBones(threeBone, 'a');
    const angles = solveCCDIK(world, chain3, { x: 20, y: 5 }, threeBone);
    const solved = computeWorldBones(threeBone, 'a', {
      a: { angle: angles.a },
      b: { angle: angles.b },
      c: { angle: angles.c },
    });
    expect(solved.c.end.x).toBeCloseTo(20, 0);
    expect(solved.c.end.y).toBeCloseTo(5, 0);
  });

  it('dispatches long chains to CCD from solveIK', () => {
    const world = computeWorldBones(threeBone, 'a');
    const angles = solveIK(world, { ...chain3, solver: undefined }, { x: 15, y: 0 }, threeBone);
    expect(Object.keys(angles)).toEqual(['a', 'b', 'c']);
  });
});
