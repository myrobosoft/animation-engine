import type { Camera, CameraKeyframe } from './types';
import { ease } from './animation';

export interface CameraState {
  x: number;
  y: number;
  zoom: number;
}

export function sampleCamera(camera: Camera, time: number): CameraState {
  const kfs = camera.keyframes;
  if (kfs.length === 0) return { x: 0, y: 0, zoom: 1 };
  if (kfs.length === 1) return { x: kfs[0].x, y: kfs[0].y, zoom: kfs[0].zoom };

  // قبل از اولین
  if (time <= kfs[0].time) return { x: kfs[0].x, y: kfs[0].y, zoom: kfs[0].zoom };
  // بعد از آخرین
  if (time >= kfs[kfs.length - 1].time) {
    const last = kfs[kfs.length - 1];
    return { x: last.x, y: last.y, zoom: last.zoom };
  }

  for (let i = 0; i < kfs.length - 1; i++) {
    const a = kfs[i];
    const b = kfs[i + 1];
    if (time >= a.time && time <= b.time) {
      const span = b.time - a.time || 1;
      const t = ease((time - a.time) / span, a.easing);
      return {
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
        zoom: a.zoom + (b.zoom - a.zoom) * t,
      };
    }
  }
  return { x: kfs[0].x, y: kfs[0].y, zoom: kfs[0].zoom };
}

export function addCameraKeyframe(camera: Camera, kf: CameraKeyframe): void {
  const existing = camera.keyframes.findIndex((k) => Math.abs(k.time - kf.time) < 0.001);
  if (existing >= 0) camera.keyframes[existing] = kf;
  else camera.keyframes.push(kf);
  camera.keyframes.sort((a, b) => a.time - b.time);
}

export function deleteCameraKeyframe(camera: Camera, time: number): boolean {
  const idx = camera.keyframes.findIndex((k) => Math.abs(k.time - time) < 0.001);
  if (idx < 0) return false;
  if (camera.keyframes.length <= 1) return false;
  camera.keyframes.splice(idx, 1);
  return true;
}