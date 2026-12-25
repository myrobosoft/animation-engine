import { describe, expect, it } from 'vitest';
import {
  CAMERA_3D_LIMITS,
  DEFAULT_CAMERA_3D,
  clampCamera3D,
  projectPoint3D,
  projectSkeleton3D,
  rotatePoint3D,
  type Camera3D,
} from './projection3d';
import type { WorldBone } from './skeleton';

const FLAT: Camera3D = { yawDeg: 0, pitchDeg: 0, distance: 600 };

function bone(id: string, sx: number, sy: number, ex: number, ey: number): WorldBone {
  const dx = ex - sx;
  const dy = ey - sy;
  return {
    id,
    parentId: null,
    start: { x: sx, y: sy },
    end: { x: ex, y: ey },
    angleWorld: Math.atan2(dy, dx),
    length: Math.hypot(dx, dy),
  };
}

describe('3D camera projection', () => {
  it('is an identity-style projection when yaw and pitch are zero', () => {
    const p = projectPoint3D({ x: 10, y: 20, z: 0 }, FLAT);
    expect(p.x).toBeCloseTo(10, 6);
    expect(p.y).toBeCloseTo(20, 6);
    expect(p.scale).toBeCloseTo(1, 6);
    expect(p.depth).toBeCloseTo(600, 6);
    expect(p.visible).toBe(true);
    const centered = projectPoint3D({ x: 10, y: 0, z: 0 }, FLAT, { x: 100, y: 50 });
    expect(centered.x).toBeCloseTo(110, 6);
    expect(centered.y).toBeCloseTo(50, 6);
  });

  it('rotates around Y and X axes and changes perspective scale with depth', () => {
    const yaw90: Camera3D = { yawDeg: 90, pitchDeg: 0, distance: 600 };
    const rot = rotatePoint3D({ x: 100, y: 0, z: 0 }, yaw90);
    expect(rot.x).toBeCloseTo(0, 6);
    expect(rot.z).toBeCloseTo(-100, 6);
    const p = projectPoint3D({ x: 100, y: 0, z: 0 }, yaw90);
    expect(p.x).toBeCloseTo(0, 6);
    expect(p.depth).toBeCloseTo(700, 6);
    expect(p.scale).toBeCloseTo(600 / 700, 6);

    const pitch90: Camera3D = { yawDeg: 0, pitchDeg: 90, distance: 600 };
    const rp = rotatePoint3D({ x: 0, y: 100, z: 0 }, pitch90);
    expect(rp.y).toBeCloseTo(0, 6);
    expect(rp.z).toBeCloseTo(100, 6);
    const pp = projectPoint3D({ x: 0, y: 100, z: 0 }, pitch90);
    expect(pp.scale).toBeGreaterThan(1);
  });

  it('hides points behind the camera and clamps camera limits', () => {
    const behind = projectPoint3D({ x: 0, y: 0, z: 10000 }, FLAT);
    expect(behind.visible).toBe(false);
    expect(behind.scale).toBe(0);
    const clamped = clampCamera3D({ yawDeg: 999, pitchDeg: -999, distance: 10 });
    expect(clamped.yawDeg).toBe(CAMERA_3D_LIMITS.yawMax);
    expect(clamped.pitchDeg).toBe(CAMERA_3D_LIMITS.pitchMin);
    expect(clamped.distance).toBe(CAMERA_3D_LIMITS.distanceMin);
    expect(clampCamera3D(DEFAULT_CAMERA_3D)).toEqual(DEFAULT_CAMERA_3D);
  });

  it('projects skeleton bones and sorts them from farthest to nearest', () => {
    const bones: Record<string, WorldBone> = {
      near: bone('near', 80, 0, 120, 0),
      far: bone('far', -120, 0, -80, 0),
      zero: bone('zero', 0, 0, 0, 0),
    };
    const list = projectSkeleton3D(bones, DEFAULT_CAMERA_3D);
    expect(list.map((b) => b.id)).not.toContain('zero');
    expect(list.length).toBe(2);
    for (let i = 1; i < list.length; i++) {
      expect(list[i - 1].depth).toBeGreaterThanOrEqual(list[i].depth);
    }
    for (const b of list) {
      expect(Number.isFinite(b.start.x)).toBe(true);
      expect(Number.isFinite(b.end.y)).toBe(true);
      expect(b.scale).toBeGreaterThan(0);
    }
  });
});
