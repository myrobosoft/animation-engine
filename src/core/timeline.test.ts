import { describe, expect, it } from 'vitest';
import type { AnimationClip } from './types';
import {
  buildKeyframeRows,
  clampTime,
  moveKeyframe,
  pixelsPerSecondToFit,
  snapTime,
  timeToX,
  xToTime,
} from './timeline';

function makeClip(): AnimationClip {
  return {
    id: 'idle',
    name: 'Idle',
    duration: 2,
    loop: true,
    keyframes: [
      { time: 0, easing: { type: 'linear' }, poses: { root: { boneId: 'root', angle: 0, position: { x: 0, y: 0 } } } },
      { time: 1, easing: { type: 'linear' }, poses: { root: { boneId: 'root', angle: 0.5, position: { x: 0, y: 0 } } } },
      { time: 1.5, easing: { type: 'linear' }, poses: { root: { boneId: 'root', angle: 0.5, position: { x: 0, y: 0 } } } },
    ],
  };
}

describe('timeline helpers', () => {
  it('snaps to the given step and clamps to the clip range', () => {
    expect(snapTime(0.123, 0.05)).toBeCloseTo(0.1);
    expect(snapTime(0.18, 0)).toBe(0.18);
    expect(clampTime(-3, 2)).toBe(0);
    expect(clampTime(9, 2)).toBe(2);
    expect(clampTime(Number.NaN, 2)).toBe(0);
  });

  it('converts between time and pixels and fits a clip into a width', () => {
    expect(timeToX(1.5, 100)).toBe(150);
    expect(xToTime(150, 100)).toBe(1.5);
    expect(xToTime(150, 0)).toBe(0);
    expect(pixelsPerSecondToFit(2, 600)).toBe(300);
    expect(pixelsPerSecondToFit(0, 600)).toBe(120);
  });

  it('moves a keyframe, clamps it, and keeps the clip sorted', () => {
    const clip = makeClip();
    const moved = moveKeyframe(clip, 0, 1.9);
    expect(moved?.time).toBeCloseTo(1.9);
    expect(clip.keyframes.map((keyframe) => keyframe.time)).toEqual([1, 1.5, 1.9]);
    expect(moveKeyframe(clip, 0, -5)!.time).toBe(0);
    expect(moveKeyframe(clip, 99, 1)).toBeNull();
  });

  it('builds one row per keyed bone and flags only poses that changed', () => {
    const rows = buildKeyframeRows(makeClip());
    expect(rows.map((row) => row.boneId)).toEqual(['root']);
    expect(rows[0].cells.map((cell) => [cell.keyframeIndex, cell.changed])).toEqual([
      [0, true],
      [1, true],
      [2, false],
    ]);
  });
});
